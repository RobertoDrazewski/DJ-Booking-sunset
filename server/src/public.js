import { createHash, randomBytes } from 'node:crypto';
import express from 'express';
import rateLimit from 'express-rate-limit';
import { eventHours, isBlockedDate, todayISO } from '../../shared/constants.js';
import { isAdmin, same } from './auth.js';
import { env } from './config.js';
import { all, get, hourlyRate, run, tx } from './db.js';
import { notifyApplication, notifyNewBooking, notifyNewDj } from './push.js';
import { welcomeMail } from './chat.js';
import { availability, capacity, eventsOn, terraneaOn } from './bookings.js';
import { applySchema, bookingSchema, djSchema } from './validation.js';

import { publicChat } from './chat.js';
const api = express.Router();
api.use('/chat', publicChat);
const limiter = (limit) => rateLimit({ windowMs: 60 * 60 * 1000, limit, standardHeaders: true, legacyHeaders: false });
const registerLimit = limiter(10);
const applyLimit = limiter(30);
const MAX_DJS = 200;
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from(randomBytes(6), (b) => ALPHABET[b % ALPHABET.length]).join('');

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

/** Decodifica una foto JPEG enviada como data URL. null si no es válida. */
function jpeg(dataUrl) {
  const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!m) return null;
  const b = Buffer.from(m[1], 'base64');
  return b.length > 1000 && b.length <= 650_000 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? b : null;
}

// Estadísticas propias, sin cookies ni datos personales: el visitante es un código que cambia cada día.
const EVENTS = new Set(['visit', 'signup', 'instagram', 'finca']);
api.post('/m', (req, res) => {
  res.sendStatus(204);
  const ua = String(req.headers['user-agent'] || '');
  if (!ua || /bot|crawl|spider|slurp|preview|headless|lighthouse|curl|wget/i.test(ua)) return;
  const event = String(req.body?.e || '');
  if (!EVENTS.has(event)) return;
  const day = todayISO();
  const visitor = createHash('sha256').update(`${day}|${req.ip}|${ua}|${env.sessionSecret}`).digest('hex').slice(0, 16);
  const clean = (v, n) => String(v || '').replace(/[^\w-]/g, '').slice(0, n) || null;
  const origin = ['directo', 'instagram', 'google', 'whatsapp', 'facebook', 'terranea', 'otro'].includes(req.body?.o) ? req.body.o : null;
  try { run('INSERT INTO metrics (day, event, place, visitor, lang, origin, device) VALUES (?,?,?,?,?,?,?)', day, event, clean(req.body?.l, 30), visitor, clean(req.body?.i, 2), origin, /mobile|android|iphone/i.test(ua) ? 'celular' : 'computadora'); } catch { /* nunca rompe la web */ }
});

api.get('/health', (_req, res) => res.json({ ok: true }));
api.get('/config', (_req, res) => res.json({ turnstileSiteKey: env.turnstileSiteKey }));

// Solo datos de presentación: nada de contacto, equipo ni código.
api.get('/djs', (_req, res) => res.json(all('SELECT id, name, styles, instagram, bio FROM djs WHERE visible = 1 ORDER BY name COLLATE NOCASE')));

api.get('/dj/:id/photo/:pos', (req, res) => {
  const row = get(`SELECT p.data, d.visible FROM dj_photos p JOIN djs d ON d.id = p.dj_id WHERE p.dj_id = ? AND p.pos = ?`, Number(req.params.id) || 0, Number(req.params.pos));
  if (!row || (!row.visible && !isAdmin(req))) return res.status(404).end();
  res.set('Content-Type', 'image/jpeg').set('Cache-Control', 'private, max-age=3600').send(Buffer.from(row.data));
});

api.post('/djs', registerLimit, captcha, (req, res) => {
  const d = djSchema.parse(req.body);
  if (d.website) return res.status(201).json({ code: newCode() }); // un bot: se simula el alta y no se guarda nada
  const photos = d.photos.map(jpeg);
  if (photos.includes(null)) return res.status(400).json({ error: 'invalid', fields: { photos: ['jpeg'] } });
  if (get('SELECT COUNT(*) AS n FROM djs').n >= MAX_DJS) return res.status(503).json({ error: 'full' });
  if (get('SELECT 1 AS x FROM djs WHERE email = ?', d.email)) return res.status(409).json({ error: 'exists' });
  const code = newCode();
  let djId = 0;
  tx(() => {
    const id = djId = run(`INSERT INTO djs (name, email, phone, instagram, styles, bio, power_w, speakers, mixer, own_booth, equipment_notes, code)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`, d.name, d.email, d.phone, d.instagram, d.styles, d.bio, d.powerW, d.speakers, d.mixer, Number(d.ownBooth), d.equipmentNotes, code).lastInsertRowid;
    photos.forEach((p, i) => run('INSERT INTO dj_photos (dj_id, pos, data) VALUES (?, ?, ?)', id, i, p));
  });
  notifyNewDj(d.name);
  welcomeMail('dj', Number(djId));
  res.status(201).json({ code });
});

api.get('/gigs', (_req, res) => {
  const hourly = hourlyRate();
  res.json(all("SELECT id, date, start, end, note, CASE WHEN ext_ref IS NULL THEN place ELSE '' END AS place, people, rate, status FROM gigs WHERE date >= ? AND status != 'cancelada' ORDER BY date", todayISO()).map((g) => {
    const hours = eventHours(g.start, g.end);
    const rate = g.rate ?? hourly;
    return { id: g.id, date: g.date, start: g.start, end: g.end, note: g.note, place: g.place, people: g.people, status: g.status, hours, rate, total: rate ? Math.round(hours * rate) : null };
  }));
});

api.post('/gigs/:id/apply', applyLimit, (req, res) => {
  const { email, code } = applySchema.parse(req.body);
  const dj = get('SELECT id, name, code FROM djs WHERE email = ?', email);
  if (!dj || !same(dj.code, code)) return res.status(403).json({ error: 'credentials' });
  if (get('SELECT removed FROM djs WHERE id = ?', dj.id).removed) return res.status(403).json({ error: 'removed' });
  const gig = get('SELECT id, date, status FROM gigs WHERE id = ?', Number(req.params.id) || 0);
  if (!gig || gig.date < todayISO() || gig.status === 'cancelada') return res.status(404).json({ error: 'not_found' });
  if (gig.status !== 'abierta') return res.status(409).json({ error: 'closed' });
  if (run('INSERT OR IGNORE INTO applications (gig_id, dj_id) VALUES (?, ?)', gig.id, dj.id).changes) notifyApplication(dj.name, gig.date);
  res.json({ ok: true });
});

// Reservas de eventos: cualquier empresa o persona puede pedir un DJ para su fecha. Terranea tiene prioridad sobre el calendario.
const bookingLimit = limiter(8);
api.get('/booking/availability', (_req, res) => {
  const from = todayISO();
  const to = new Date(Date.parse(`${from}T12:00:00Z`) + 365 * 864e5).toISOString().slice(0, 10);
  res.json({ from, ...availability(from, to) });
});

api.post('/booking', bookingLimit, captcha, (req, res) => {
  const b = bookingSchema.parse(req.body);
  if (b.website) return res.status(201).json({ ok: true }); // un bot: se simula y no se guarda
  if (b.date < todayISO()) return res.status(400).json({ error: 'invalid', fields: { date: ['past'] } });
  if (isBlockedDate(b.date)) return res.status(409).json({ error: 'date_full' });
  if (eventsOn(b.date) >= capacity() || (b.venue === 'terranea' && terraneaOn(b.date))) return res.status(409).json({ error: 'date_full' });
  const dup = get("SELECT 1 AS x FROM bookings WHERE email = ? AND date = ? AND status IN ('pendiente','confirmada')", b.email, b.date);
  if (dup) return res.status(409).json({ error: 'duplicate' });
  const bookingId = run('INSERT INTO bookings (source, company, contact, email, phone, date, start, end, venue, place, guests, note) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',
    'web', b.company, b.contact, b.email, b.phone, b.date, b.start, b.end, b.venue, b.venue === 'terranea' ? 'Terranea Casa Rural' : b.place, b.guests, b.note).lastInsertRowid;
  notifyNewBooking(b.company, b.date);
  welcomeMail('booking', Number(bookingId));
  res.status(201).json({ ok: true });
});

export default api;
