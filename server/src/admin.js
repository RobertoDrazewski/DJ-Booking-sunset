import express from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { eventHours } from '../../shared/constants.js';
import { env } from './config.js';
import { login, logout, requireAdmin } from './auth.js';
import { all, get, hourlyRate, run, tx } from './db.js';
import { pushEnabled, pushTest, unseen } from './push.js';
import { gigSchema } from './validation.js';

const api = express.Router();
api.post('/login', rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, skipSuccessfulRequests: true }), login);
api.post('/logout', logout);
api.use(requireAdmin);

const id = (req) => Number(req.params.id) || 0;
const notFound = (res) => res.status(404).json({ error: 'not_found' });

api.get('/djs', (_req, res) => res.json(all(`
  SELECT d.id, d.created_at AS createdAt, d.name, d.email, d.phone, d.instagram, d.styles, d.bio, d.power_w AS powerW, d.speakers, d.mixer,
    d.own_booth AS ownBooth, d.equipment_notes AS equipmentNotes, d.code, d.visible, d.seen,
    (SELECT COUNT(*) FROM applications a WHERE a.dj_id = d.id) AS applications
  FROM djs d ORDER BY d.created_at DESC, d.id DESC`).map((d) => ({ ...d, ownBooth: Boolean(d.ownBooth), visible: Boolean(d.visible), seen: Boolean(d.seen) }))));

api.get('/unseen', (_req, res) => res.json({ count: unseen() }));
api.post('/djs/seen', (_req, res) => { run('UPDATE djs SET seen = 1 WHERE seen = 0'); res.json({ ok: true }); });

api.get('/push/key', (_req, res) => res.json({ enabled: pushEnabled, key: env.vapidPublic }));
api.post('/push/subscribe', (req, res) => {
  const s = z.object({ endpoint: z.string().url().max(600), keys: z.object({ p256dh: z.string().max(200), auth: z.string().max(100) }) }).parse(req.body);
  run('INSERT INTO push_subs (endpoint, p256dh, auth) VALUES (?,?,?) ON CONFLICT(endpoint) DO UPDATE SET p256dh = excluded.p256dh, auth = excluded.auth', s.endpoint, s.keys.p256dh, s.keys.auth);
  res.json({ ok: true });
});
api.post('/push/unsubscribe', (req, res) => {
  run('DELETE FROM push_subs WHERE endpoint = ?', z.string().max(600).parse(req.body?.endpoint));
  res.json({ ok: true });
});
api.post('/push/test', async (_req, res) => res.json({ sent: await pushTest() }));

api.patch('/djs/:id', (req, res) => {
  const visible = z.boolean().parse(req.body?.visible);
  if (!run('UPDATE djs SET visible = ? WHERE id = ?', Number(visible), id(req)).changes) return notFound(res);
  res.json({ ok: true });
});

api.delete('/djs/:id', (req, res) => {
  tx(() => {
    // Una fecha que tenía a este DJ confirmado vuelve a quedar abierta.
    run("UPDATE gigs SET status = 'abierta', dj_id = NULL WHERE dj_id = ? AND status = 'cubierta'", id(req));
    run('DELETE FROM djs WHERE id = ?', id(req));
  });
  res.json({ ok: true });
});

api.get('/settings', (_req, res) => res.json({ hourlyRate: hourlyRate() }));
api.put('/settings', (req, res) => {
  const rate = z.preprocess((v) => (v === '' || v == null ? null : v), z.coerce.number().int().min(0).max(10_000_000).nullable()).parse(req.body?.hourlyRate);
  if (rate) run("INSERT INTO settings (key, value) VALUES ('hourly_rate', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", String(rate));
  else run("DELETE FROM settings WHERE key = 'hourly_rate'");
  res.json({ ok: true });
});

function gigView(g, hourly) {
  const hours = eventHours(g.start, g.end);
  const rate = g.rate ?? hourly;
  const applicants = all('SELECT d.id, d.name, d.phone, d.email FROM applications a JOIN djs d ON d.id = a.dj_id WHERE a.gig_id = ? ORDER BY a.created_at', g.id);
  const dj = g.dj_id ? get('SELECT id, name, phone FROM djs WHERE id = ?', g.dj_id) : null;
  return { id: g.id, date: g.date, start: g.start, end: g.end, note: g.note, rateOverride: g.rate, status: g.status, hours, rate, total: rate ? Math.round(hours * rate) : null, applicants, dj };
}

api.get('/gigs', (_req, res) => {
  const hourly = hourlyRate();
  res.json(all('SELECT * FROM gigs ORDER BY date').map((g) => gigView(g, hourly)));
});

const dateTaken = (date, except = 0) => get('SELECT 1 AS x FROM gigs WHERE date = ? AND id != ?', date, except);

api.post('/gigs', (req, res) => {
  const g = gigSchema.parse(req.body);
  if (dateTaken(g.date)) return res.status(409).json({ error: 'date_taken' });
  run('INSERT INTO gigs (date, start, end, note, rate) VALUES (?,?,?,?,?)', g.date, g.start, g.end, g.note, g.rate);
  res.json({ ok: true });
});

api.put('/gigs/:id', (req, res) => {
  const g = gigSchema.parse(req.body);
  const cur = get('SELECT status, dj_id AS djId FROM gigs WHERE id = ?', id(req));
  if (!cur) return notFound(res);
  if (dateTaken(g.date, id(req))) return res.status(409).json({ error: 'date_taken' });
  // Cancelar conserva al DJ; reabrir una fecha cancelada la deja cubierta si ya tenía DJ confirmado.
  let status = g.status ?? cur.status;
  if (status === 'abierta' && cur.djId) status = 'cubierta';
  run('UPDATE gigs SET date=?, start=?, end=?, note=?, rate=?, status=? WHERE id=?', g.date, g.start, g.end, g.note, g.rate, status, id(req));
  res.json({ ok: true });
});

api.delete('/gigs/:id', (req, res) => {
  run('DELETE FROM gigs WHERE id = ?', id(req));
  res.json({ ok: true });
});

// Confirmar un DJ para la fecha, o reabrirla con djId null.
api.put('/gigs/:id/dj', (req, res) => {
  const djId = z.number().int().nullable().parse(req.body?.djId);
  if (!get('SELECT 1 AS x FROM gigs WHERE id = ?', id(req))) return notFound(res);
  if (djId === null) {
    run("UPDATE gigs SET dj_id = NULL, status = 'abierta' WHERE id = ?", id(req));
    return res.json({ ok: true });
  }
  if (!get('SELECT 1 AS x FROM djs WHERE id = ?', djId)) return notFound(res);
  tx(() => {
    run('INSERT OR IGNORE INTO applications (gig_id, dj_id) VALUES (?, ?)', id(req), djId);
    run("UPDATE gigs SET dj_id = ?, status = 'cubierta' WHERE id = ?", djId, id(req));
  });
  res.json({ ok: true });
});

api.delete('/gigs/:id/applications/:djId', (req, res) => {
  run('DELETE FROM applications WHERE gig_id = ? AND dj_id = ?', id(req), Number(req.params.djId) || 0);
  res.json({ ok: true });
});

export default api;
