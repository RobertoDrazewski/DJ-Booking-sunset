import express from 'express';
import rateLimit from 'express-rate-limit';
import { todayISO } from '../../shared/constants.js';
import { isAdmin } from './auth.js';
import { env } from './config.js';
import { all, get, run } from './db.js';
import { mailAnswer, mailNewRequest, mailReceived } from './mailer.js';
import { requestSchema } from './validation.js';

const api = express.Router();
const strict = rateLimit({ windowMs: 60 * 60 * 1000, limit: 15, standardHeaders: true, legacyHeaders: false });

async function captcha(req, res, next) {
  if (!env.turnstileSecret) return next();
  const token = typeof req.body?.captcha === 'string' ? req.body.captcha : '';
  if (!token) return res.status(400).json({ error: 'captcha' });
  try {
    const form = new URLSearchParams({ secret: env.turnstileSecret, response: token });
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: form, signal: AbortSignal.timeout(8000) });
    if (!(await r.json()).success) return res.status(400).json({ error: 'captcha' });
    next();
  } catch (e) {
    console.error('turnstile', e.message);
    res.status(503).json({ error: 'captcha' });
  }
}

api.get('/health', (_req, res) => res.json({ ok: true }));
api.get('/config', (_req, res) => res.json({ turnstileSiteKey: env.turnstileSiteKey }));
api.get('/blocked', (_req, res) => res.json(all('SELECT date FROM blocks WHERE date >= ?', todayISO()).map((r) => r.date)));

// Solo datos de presentación: sin precios ni contacto. De las redes, únicamente Instagram.
api.get('/djs', (_req, res) => res.json(all(`
  SELECT p.id, p.name, p.bio, p.bio_en, p.bio_it, p.styles, p.instagram, p.photo_v AS v, p.photo IS NOT NULL AS hasPhoto FROM providers p
  JOIN categories c ON c.id = p.category_id WHERE c.name = 'DJs' AND p.public = 1 AND p.active = 1 ORDER BY p.name`)));

api.get('/photo/:id', (req, res) => {
  const p = get('SELECT photo, public, active FROM providers WHERE id = ?', Number(req.params.id) || 0);
  if (!p?.photo || (!(p.public && p.active) && !isAdmin(req))) return res.status(404).end();
  res.set('Content-Type', 'image/jpeg').set('Cache-Control', 'private, max-age=86400').send(Buffer.from(p.photo));
});

api.post('/requests', strict, captcha, async (req, res) => {
  const d = requestSchema.parse(req.body);
  if (get('SELECT 1 AS x FROM blocks WHERE date = ?', d.date)) return res.status(409).json({ error: 'busy' });
  const { lastInsertRowid: id } = run('INSERT INTO requests (lang, date, event_type, name, data) VALUES (?, ?, ?, ?, ?)', d.lang, d.date, d.eventType, d.name, JSON.stringify(d));
  // La solicitud ya quedó guardada: un fallo de correo no debe hacer que el cliente la duplique.
  const results = await Promise.allSettled([mailNewRequest(Number(id), d), mailReceived(d)]);
  for (const r of results) if (r.status === 'rejected') console.error('mail', r.reason.message);
  res.status(201).json({ ok: true });
});

const byToken = (token) => get(`SELECT q.price, q.includes, r.id, r.status, r.data
  FROM quotes q JOIN requests r ON r.id = q.request_id WHERE q.token = ?`, token);

api.get('/quote/:token', (req, res) => {
  const q = byToken(req.params.token);
  if (!q) return res.status(404).json({ error: 'not_found' });
  const d = JSON.parse(q.data);
  res.json({ price: q.price, includes: q.includes, status: q.status, lang: d.lang, eventType: d.eventType, date: d.date, start: d.start, end: d.end });
});

// La respuesta se registra solo con POST: abrir el enlace no cambia nada.
api.post('/quote/:token', strict, (req, res) => {
  const q = byToken(req.params.token);
  if (!q) return res.status(404).json({ error: 'not_found' });
  if (q.status !== 'cotizada') return res.status(409).json({ error: 'closed' });
  const accepted = req.body?.accept === true;
  const status = accepted ? 'aceptada' : 'cancelada';
  run('UPDATE requests SET status = ? WHERE id = ?', status, q.id);
  run("UPDATE quotes SET answered_at = datetime('now') WHERE request_id = ?", q.id);
  mailAnswer(q.id, JSON.parse(q.data), accepted).catch((e) => console.error('mail', e.message));
  res.json({ status });
});

export default api;
