import { randomBytes } from 'node:crypto';
import express from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { env } from './config.js';
import { all, get, run } from './db.js';
import { sendMail } from './mail.js';
import { notifyChat } from './push.js';

const KINDS = { booking: 'bookings', dj: 'djs' };
const bodySchema = z.object({ body: z.string().trim().min(1).max(1500) });

/** Dirección privada del chat de un cliente o de un DJ (se crea la primera vez). */
export function threadLink(kind, refId) {
  let t = get('SELECT token FROM chat_threads WHERE kind = ? AND ref_id = ?', kind, refId)?.token;
  if (!t) { t = randomBytes(18).toString('base64url'); run('INSERT INTO chat_threads (token, kind, ref_id) VALUES (?,?,?)', t, kind, refId); }
  return `${env.siteUrl}/chat/${t}`;
}

const person = (kind, id) => (kind === 'dj'
  ? get('SELECT name, email FROM djs WHERE id = ?', id)
  : (() => { const b = get('SELECT company, contact, email FROM bookings WHERE id = ?', id); return b && { name: b.contact || b.company, email: b.email }; })());
const messages = (kind, id) => all('SELECT id, created_at AS at, from_admin AS fromAdmin, body FROM chat_messages WHERE kind = ? AND ref_id = ? ORDER BY id', kind, id);

/** Correo de bienvenida con el enlace al chat. El texto de la conversación nunca viaja por correo. */
export function welcomeMail(kind, id) {
  const p = person(kind, id);
  if (!p?.email) return;
  const what = kind === 'dj' ? 'tu alta en nuestra cartera de DJs' : 'tu pedido de DJ para tu evento';
  sendMail({
    to: p.email, subject: 'Recibimos tu solicitud · Sunset Sessions Mza',
    text: `Hola ${p.name},\n\nRecibimos ${what}. Vamos a responderte por el chat privado de nuestra web, donde queda toda la conversación:\n\n${threadLink(kind, id)}\n\nGuardá este enlace: es solo tuyo.\n\nSunset Sessions Mza\n${env.siteUrl}\n`,
  });
}

// --- Cliente o DJ, desde el enlace privado
export const publicChat = express.Router();
const find = (token) => get('SELECT kind, ref_id AS id FROM chat_threads WHERE token = ?', String(token).slice(0, 60));
const todayAR = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Mendoza' }).format(new Date());
/** Datos para puntuar al DJ: solo en pedidos con DJ asignado y una vez que pasó la fecha del evento. */
const ratingInfo = (t) => {
  if (t.kind !== 'booking') return null;
  const b = get('SELECT b.date, b.dj_id AS djId, d.name AS dj FROM bookings b LEFT JOIN djs d ON d.id = b.dj_id WHERE b.id = ?', t.id);
  if (!b?.djId || b.date > todayAR()) return null;
  const r = get('SELECT score, comment FROM dj_ratings WHERE booking_id = ?', t.id);
  return { dj: b.dj, score: r?.score ?? null, comment: r?.comment ?? '' };
};
publicChat.get('/:token', (req, res) => {
  const t = find(req.params.token);
  const p = t && person(t.kind, t.id);
  if (!p) return res.status(404).json({ error: 'not_found' });
  run('UPDATE chat_messages SET read = 1 WHERE kind = ? AND ref_id = ? AND from_admin = 1', t.kind, t.id);
  res.json({ name: p.name, messages: messages(t.kind, t.id), rating: ratingInfo(t) });
});
publicChat.post('/:token/rating', rateLimit({ windowMs: 10 * 60 * 1000, limit: 20 }), (req, res) => {
  const t = find(req.params.token);
  if (!t || !person(t.kind, t.id)) return res.status(404).json({ error: 'not_found' });
  if (!ratingInfo(t)) return res.status(409).json({ error: 'not_ratable' });
  const { score, comment } = z.object({ score: z.coerce.number().int().min(1).max(5), comment: z.string().trim().max(400).default('') }).parse(req.body);
  const dj = get('SELECT dj_id AS id FROM bookings WHERE id = ?', t.id).id;
  run(`INSERT INTO dj_ratings (booking_id, dj_id, score, comment) VALUES (?,?,?,?)
       ON CONFLICT(booking_id) DO UPDATE SET score = excluded.score, comment = excluded.comment, dj_id = excluded.dj_id`, t.id, dj, score, comment);
  res.json({ ok: true });
});
publicChat.post('/:token', rateLimit({ windowMs: 10 * 60 * 1000, limit: 30 }), (req, res) => {
  const t = find(req.params.token);
  const p = t && person(t.kind, t.id);
  if (!p) return res.status(404).json({ error: 'not_found' });
  const { body } = bodySchema.parse(req.body);
  run('INSERT INTO chat_messages (kind, ref_id, from_admin, body) VALUES (?,?,0,?)', t.kind, t.id, body);
  notifyChat(p.name);
  res.status(201).json({ ok: true });
});

// --- Panel
export const adminChat = express.Router();
adminChat.get('/unread', (_req, res) => {
  const rows = all('SELECT kind, ref_id AS id, COUNT(*) AS n FROM chat_messages WHERE from_admin = 0 AND read = 0 GROUP BY kind, ref_id');
  res.json(Object.fromEntries(rows.map((r) => [`${r.kind}-${r.id}`, r.n])));
});
adminChat.get('/:kind/:id', (req, res) => {
  const { kind } = req.params; const id = Number(req.params.id) || 0;
  if (!KINDS[kind] || !person(kind, id)) return res.status(404).json({ error: 'not_found' });
  run('UPDATE chat_messages SET read = 1 WHERE kind = ? AND ref_id = ? AND from_admin = 0', kind, id);
  res.json({ messages: messages(kind, id), hasEmail: Boolean(person(kind, id).email) });
});
adminChat.post('/:kind/:id', async (req, res) => {
  const { kind } = req.params; const id = Number(req.params.id) || 0;
  const p = KINDS[kind] && person(kind, id);
  if (!p) return res.status(404).json({ error: 'not_found' });
  const { body } = bodySchema.parse(req.body);
  run('INSERT INTO chat_messages (kind, ref_id, from_admin, body, read) VALUES (?,?,1,?,0)', kind, id, body);
  // Solo avisamos que hay un mensaje nuevo: la conversación se lee dentro de la web.
  const sent = await sendMail({
    to: p.email, subject: 'Tenés un mensaje nuevo · Sunset Sessions Mza',
    text: `Hola ${p.name},\n\nTenés un mensaje nuevo en tu chat privado:\n\n${threadLink(kind, id)}\n\nSunset Sessions Mza\n${env.siteUrl}\n`,
  });
  res.status(201).json({ ok: true, notified: sent });
});
