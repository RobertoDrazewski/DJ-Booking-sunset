import { randomBytes } from 'node:crypto';
import express from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { EVENT_TYPES, NEEDS, STATUSES } from '../../shared/constants.js';
import { login, logout, requireAdmin } from './auth.js';
import { all, get, run, tx } from './db.js';
import { detailRows, mailQuote } from './mailer.js';
import { isoDate, providerSchema, quoteSchema } from './validation.js';

const api = express.Router();
api.post('/login', rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, skipSuccessfulRequests: true }), login);
api.post('/logout', logout);
api.use(requireAdmin);

const id = (req) => Number(req.params.id) || 0;
const notFound = (res) => res.status(404).json({ error: 'not_found' });

api.get('/requests', (_req, res) => res.json(all(`SELECT r.id, r.status, r.date, r.event_type AS eventType, r.name, q.price, q.cost
  FROM requests r LEFT JOIN quotes q ON q.request_id = r.id ORDER BY r.id DESC`)));

api.get('/requests/:id', (req, res) => {
  const r = get('SELECT * FROM requests WHERE id = ?', id(req));
  if (!r) return notFound(res);
  const data = JSON.parse(r.data);
  const q = get('SELECT items, cost, price, includes, sent_at AS sentAt FROM quotes WHERE request_id = ?', r.id);
  res.json({ id: r.id, status: r.status, data, rows: detailRows(data, 'es'), quote: q ? { ...q, items: JSON.parse(q.items) } : null });
});

api.patch('/requests/:id', (req, res) => {
  const status = z.enum(STATUSES).parse(req.body?.status);
  if (!run('UPDATE requests SET status = ? WHERE id = ?', status, id(req)).changes) return notFound(res);
  res.json({ ok: true });
});

function saveQuote(requestId, body) {
  const q = quoteSchema.parse(body);
  const cost = q.items.reduce((s, i) => s + i.cost, 0);
  run(`INSERT INTO quotes (request_id, items, cost, price, includes) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(request_id) DO UPDATE SET items = excluded.items, cost = excluded.cost, price = excluded.price, includes = excluded.includes`,
  requestId, JSON.stringify(q.items), cost, q.price, q.includes);
  return { ...q, cost };
}

// Guardar actualiza el control interno; no envía nada al cliente.
api.put('/requests/:id/quote', (req, res) => {
  if (!get('SELECT 1 AS x FROM requests WHERE id = ?', id(req))) return notFound(res);
  saveQuote(id(req), req.body);
  res.json({ ok: true });
});

api.post('/requests/:id/send', async (req, res) => {
  const r = get('SELECT * FROM requests WHERE id = ?', id(req));
  if (!r) return notFound(res);
  if (!['solicitada', 'cotizada', 'cancelada'].includes(r.status)) return res.status(409).json({ error: 'closed' });
  if (!quoteSchema.parse(req.body).price) return res.status(400).json({ error: 'price' });
  const before = get('SELECT token, items, cost, price, includes FROM quotes WHERE request_id = ?', r.id);
  const q = saveQuote(r.id, req.body);
  const token = randomBytes(24).toString('base64url');
  // El enlace se guarda antes de enviar, para que funcione apenas llegue el correo.
  run('UPDATE quotes SET token = ? WHERE request_id = ?', token, r.id);
  try {
    await mailQuote(JSON.parse(r.data), { ...q, token });
  } catch (e) {
    console.error('mail', e.message);
    // El enlace anterior sigue mostrando el precio que el cliente ya recibió.
    if (before?.token) run('UPDATE quotes SET token=?, items=?, cost=?, price=?, includes=? WHERE request_id=?', before.token, before.items, before.cost, before.price, before.includes, r.id);
    else run('UPDATE quotes SET token = NULL WHERE request_id = ?', r.id);
    return res.status(502).json({ error: 'mail' });
  }
  run("UPDATE quotes SET sent_at = datetime('now'), answered_at = NULL WHERE request_id = ?", r.id);
  run("UPDATE requests SET status = 'cotizada' WHERE id = ?", r.id);
  res.json({ ok: true });
});

api.get('/catalog', (_req, res) => {
  const rates = all('SELECT * FROM rates');
  res.json({
    categories: all('SELECT id, name FROM categories ORDER BY id'),
    providers: all(`SELECT id, category_id AS categoryId, name, bio, bio_en, bio_it, styles, equipment, contact, social, instagram, public, active, photo_v AS v, photo IS NOT NULL AS hasPhoto
      FROM providers ORDER BY name`).map((p) => ({
      ...p, public: Boolean(p.public), active: Boolean(p.active),
      rates: Object.fromEntries(rates.filter((r) => r.provider_id === p.id).map((r) => [r.event_type, r.price])),
    })),
    baseRates: Object.fromEntries(all('SELECT * FROM base_rates').map((r) => [r.key, r.price])),
  });
});

api.post('/categories', (req, res) => {
  const name = z.string().trim().min(1).max(60).parse(req.body?.name);
  run('INSERT OR IGNORE INTO categories (name) VALUES (?)', name);
  res.json({ ok: true });
});

function saveProvider(providerId, body) {
  const p = providerSchema.parse(body);
  let photo = null;
  if (p.photo) {
    photo = Buffer.from(p.photo.replace(/^data:image\/jpeg;base64,/, ''), 'base64');
    if (photo[0] !== 0xff || photo[1] !== 0xd8) throw new z.ZodError([{ code: 'custom', path: ['photo'], message: 'jpeg' }]);
  }
  const values = [p.categoryId, p.name, p.bio, p.bio_en, p.bio_it, p.styles, p.equipment, p.contact, p.social, Number(p.public), Number(p.active), p.instagram];
  return tx(() => {
    let pid = providerId;
    if (pid) {
      run('UPDATE providers SET category_id=?, name=?, bio=?, bio_en=?, bio_it=?, styles=?, equipment=?, contact=?, social=?, public=?, active=?, instagram=? WHERE id=?', ...values, pid);
    } else {
      pid = Number(run('INSERT INTO providers (category_id, name, bio, bio_en, bio_it, styles, equipment, contact, social, public, active, instagram) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)', ...values).lastInsertRowid);
    }
    if (photo) run('UPDATE providers SET photo = ?, photo_v = photo_v + 1 WHERE id = ?', photo, pid);
    run('DELETE FROM rates WHERE provider_id = ?', pid);
    for (const [type, price] of Object.entries(p.rates)) run('INSERT INTO rates VALUES (?, ?, ?)', pid, type, price);
    return pid;
  });
}

api.post('/providers', (req, res) => res.json({ id: saveProvider(0, req.body) }));
api.put('/providers/:id', (req, res) => {
  if (!get('SELECT 1 AS x FROM providers WHERE id = ?', id(req))) return notFound(res);
  res.json({ id: saveProvider(id(req), req.body) });
});
api.delete('/providers/:id', (req, res) => {
  run('DELETE FROM providers WHERE id = ?', id(req));
  res.json({ ok: true });
});

api.put('/base-rates', (req, res) => {
  const rates = z.record(z.enum([...EVENT_TYPES, ...NEEDS]), z.coerce.number().int().min(0)).parse(req.body);
  tx(() => {
    run('DELETE FROM base_rates');
    for (const [k, v] of Object.entries(rates)) run('INSERT INTO base_rates VALUES (?, ?)', k, v);
  });
  res.json({ ok: true });
});

api.get('/blocks', (_req, res) => res.json(all('SELECT date, note FROM blocks')));
api.put('/blocks/:date', (req, res) => {
  const date = isoDate.parse(req.params.date);
  const note = z.string().trim().max(120).parse(req.body?.note ?? '');
  run('INSERT INTO blocks VALUES (?, ?) ON CONFLICT(date) DO UPDATE SET note = excluded.note', date, note);
  res.json({ ok: true });
});
api.delete('/blocks/:date', (req, res) => {
  run('DELETE FROM blocks WHERE date = ?', req.params.date);
  res.json({ ok: true });
});

export default api;
