import { randomBytes } from 'node:crypto';
import express from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { eventHours, igHandle, todayISO } from '../../shared/constants.js';
import { env } from './config.js';
import { hashPassword, login, logout, requireAdmin, requireSuper } from './auth.js';
import { all, get, hourlyRate, run, tx } from './db.js';
import { pushEnabled, pushTest, unseen } from './push.js';
import { adminBookingSchema, gigSchema, isoDate } from './validation.js';
import { capacity, eventsOn } from './bookings.js';
import { adminChat } from './chat.js';

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from(randomBytes(6), (b) => ALPHABET[b % ALPHABET.length]).join('');

const api = express.Router();
api.post('/login', rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, skipSuccessfulRequests: true }), login);
api.post('/logout', logout);
api.use(requireAdmin);

const id = (req) => Number(req.params.id) || 0;
const notFound = (res) => res.status(404).json({ error: 'not_found' });

api.use('/chat', adminChat);
api.get('/me', (req, res) => res.json(req.admin));

// Accesos al panel: solo el super admin los crea y los borra. Los encargados ven todo lo demás.
const userSchema = z.object({
  user: z.string().trim().toLowerCase().regex(/^[a-z0-9._-]{3,30}$/),
  password: z.string().min(10).max(100),
});
api.get('/users', requireSuper, (_req, res) => res.json(all('SELECT id, user, created_at AS createdAt FROM admin_users ORDER BY id')));
api.post('/users', requireSuper, (req, res) => {
  const u = userSchema.parse(req.body);
  if (u.user === env.adminUser || get('SELECT 1 AS x FROM admin_users WHERE user = ?', u.user)) return res.status(409).json({ error: 'exists' });
  run('INSERT INTO admin_users (user, password) VALUES (?, ?)', u.user, hashPassword(u.password));
  res.status(201).json({ ok: true });
});
api.put('/users/:id/password', requireSuper, (req, res) => {
  const password = userSchema.shape.password.parse(req.body?.password);
  if (!run('UPDATE admin_users SET password = ? WHERE id = ?', hashPassword(password), id(req)).changes) return notFound(res);
  res.json({ ok: true });
});
api.delete('/users/:id', requireSuper, (req, res) => {
  if (!run('DELETE FROM admin_users WHERE id = ?', id(req)).changes) return notFound(res);
  res.json({ ok: true });
});

// Clima de la finca (Maipú), sin clave ni costo: se guarda 15 minutos para no consultar de más.
let weatherCache = { at: 0, data: null };
api.get('/weather', async (_req, res) => {
  if (weatherCache.data && Date.now() - weatherCache.at < 15 * 60 * 1000) return res.json(weatherCache.data);
  try {
    const url = 'https://api.open-meteo.com/v1/forecast?latitude=-33.0&longitude=-68.79&current=temperature_2m,weather_code,wind_speed_10m,relative_humidity_2m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=America%2FArgentina%2FMendoza&forecast_days=4';
    const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error(String(r.status));
    const j = await r.json();
    weatherCache = { at: Date.now(), data: {
      now: { temp: Math.round(j.current.temperature_2m), code: j.current.weather_code, wind: Math.round(j.current.wind_speed_10m), humidity: j.current.relative_humidity_2m },
      days: j.daily.time.map((d, i) => ({ date: d, code: j.daily.weather_code[i], max: Math.round(j.daily.temperature_2m_max[i]), min: Math.round(j.daily.temperature_2m_min[i]), rain: j.daily.precipitation_probability_max[i] })),
    } };
    res.json(weatherCache.data);
  } catch (e) {
    console.error('weather', e.message);
    if (weatherCache.data) return res.json(weatherCache.data);
    res.status(502).json({ error: 'weather' });
  }
});

// Reservas de eventos (web, Terranea o cargadas a mano).
const bookingView = (b) => ({ ...b, seen: Boolean(b.seen), dj: b.dj_id ? get('SELECT id, name, phone FROM djs WHERE id = ?', b.dj_id) : null, fromTerranea: b.venue === 'terranea', rating: get('SELECT score, comment FROM dj_ratings WHERE booking_id = ?', b.id) || null });
api.get('/bookings', (_req, res) => res.json(all('SELECT * FROM bookings ORDER BY date DESC, id DESC').map(bookingView)));
api.post('/bookings/seen', (_req, res) => { run('UPDATE bookings SET seen = 1 WHERE seen = 0'); res.json({ ok: true }); });
api.post('/bookings', (req, res) => {
  const b = adminBookingSchema.parse(req.body);
  const id = run('INSERT INTO bookings (source, status, company, contact, email, phone, date, start, end, venue, place, guests, note, dj_id, price, seen) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1)',
    'manual', b.status || 'confirmada', b.company, b.contact, b.email, b.phone, b.date, b.start, b.end, b.venue, b.venue === 'terranea' && !b.place ? 'Terranea Casa Rural' : b.place, b.guests, b.note, b.djId ?? null, b.price).lastInsertRowid;
  res.status(201).json({ ok: true, id: Number(id), over: eventsOn(b.date) > capacity() });
});
api.put('/bookings/:id', (req, res) => {
  const cur = get('SELECT * FROM bookings WHERE id = ?', id(req));
  if (!cur) return notFound(res);
  const b = adminBookingSchema.parse({ ...cur, ...req.body, guests: req.body?.guests ?? cur.guests, price: req.body?.price ?? cur.price });
  const djId = req.body && 'djId' in req.body ? b.djId ?? null : cur.dj_id;
  if (djId && !get('SELECT 1 AS x FROM djs WHERE id = ?', djId)) return notFound(res);
  if (djId && (b.status || cur.status) === 'confirmada' && get("SELECT 1 AS x FROM bookings WHERE dj_id = ? AND date = ? AND status = 'confirmada' AND id != ?", djId, b.date, cur.id)) return res.status(409).json({ error: 'dj_busy' });
  run('UPDATE bookings SET status=?, company=?, contact=?, email=?, phone=?, date=?, start=?, end=?, venue=?, place=?, guests=?, note=?, dj_id=?, price=?, seen=1 WHERE id=?',
    b.status || cur.status, b.company, b.contact, b.email, b.phone, b.date, b.start, b.end, b.venue, b.place, b.guests, b.note, djId, b.price, cur.id);
  res.json({ ok: true });
});
api.delete('/bookings/:id', (req, res) => { run('DELETE FROM bookings WHERE id = ?', id(req)); res.json({ ok: true }); });

// Agenda de proveedores de eventos (baños, mesas y sillas, cocina, mozos).
const text = (v, n = 160) => String(v ?? '').trim().slice(0, n);
const providerOf = (b) => ({ name: text(b.name, 120), trade: text(b.trade, 120), contact: text(b.contact, 160), whatsapp: String(b.whatsapp ?? '').replace(/\D/g, '').slice(0, 20), phone: text(b.phone, 120), email: text(b.email, 120), note: text(b.note, 1000) });
api.get('/providers', (_req, res) => res.json(all('SELECT * FROM providers ORDER BY name COLLATE NOCASE')));
api.post('/providers', (req, res) => {
  const p = providerOf(req.body || {});
  if (!p.name) return res.status(400).json({ error: 'invalid' });
  const r = run('INSERT INTO providers (name, trade, contact, whatsapp, phone, email, note) VALUES (?,?,?,?,?,?,?)', p.name, p.trade, p.contact, p.whatsapp, p.phone, p.email, p.note);
  res.status(201).json({ ok: true, id: Number(r.lastInsertRowid) });
});
api.put('/providers/:id', (req, res) => {
  const p = providerOf(req.body || {});
  if (!p.name) return res.status(400).json({ error: 'invalid' });
  if (!get('SELECT 1 AS x FROM providers WHERE id = ?', id(req))) return notFound(res);
  run('UPDATE providers SET name=?, trade=?, contact=?, whatsapp=?, phone=?, email=?, note=? WHERE id=?', p.name, p.trade, p.contact, p.whatsapp, p.phone, p.email, p.note, id(req));
  res.json({ ok: true });
});
api.delete('/providers/:id', (req, res) => { run('DELETE FROM providers WHERE id = ?', id(req)); res.json({ ok: true }); });

api.get('/djs', (_req, res) => res.json(all(`
  SELECT d.id, d.created_at AS createdAt, d.name, d.email, d.phone, d.instagram, d.styles, d.bio, d.power_w AS powerW, d.speakers, d.mixer,
    d.own_booth AS ownBooth, d.equipment_notes AS equipmentNotes, d.code, d.visible, d.seen,
    (SELECT COUNT(*) FROM applications a WHERE a.dj_id = d.id) AS applications, d.removed,
    (SELECT ROUND(AVG(score), 1) FROM dj_ratings r WHERE r.dj_id = d.id) AS ratingAvg,
    (SELECT COUNT(*) FROM dj_ratings r WHERE r.dj_id = d.id) AS ratingCount,
    (SELECT COUNT(*) FROM dj_ratings r WHERE r.dj_id = d.id AND r.score <= 2) AS ratingLow
  FROM djs d ORDER BY d.created_at DESC, d.id DESC`).map((d) => ({ ...d, ownBooth: Boolean(d.ownBooth), visible: Boolean(d.visible), seen: Boolean(d.seen), removed: Boolean(d.removed) }))));

// Alta de un DJ desde el panel (sin fotos ni equipo obligatorios): queda habilitado y se le devuelve su código para postularse.
const zt = (max, min = 0) => z.string().trim().min(min).max(max);
const adminDjSchema = z.object({
  name: zt(60, 2), email: zt(120).toLowerCase().email(), phone: zt(40, 6), instagram: zt(200).default(''), styles: zt(120).default(''), bio: zt(800).default(''),
  powerW: z.preprocess((v) => (v === '' || v == null ? 0 : v), z.coerce.number().int().min(0).max(200_000)),
  speakers: zt(200).default(''), mixer: zt(200).default(''), ownBooth: z.boolean().default(false), equipmentNotes: zt(600).default(''),
});
api.post('/djs', (req, res) => {
  const d = adminDjSchema.parse(req.body);
  const handle = d.instagram ? igHandle(d.instagram) : '';
  if (handle === null) return res.status(400).json({ error: 'invalid', fields: { instagram: ['instagram'] } });
  if (get('SELECT 1 AS x FROM djs WHERE email = ?', d.email)) return res.status(409).json({ error: 'exists' });
  const code = newCode();
  const idNew = run(`INSERT INTO djs (name, email, phone, instagram, styles, bio, power_w, speakers, mixer, own_booth, equipment_notes, code, seen)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,1)`, d.name, d.email, d.phone, handle || '', d.styles, d.bio, d.powerW, d.speakers, d.mixer, Number(d.ownBooth), d.equipmentNotes, code).lastInsertRowid;
  res.status(201).json({ ok: true, id: Number(idNew), code });
});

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

// Un DJ que canceló un evento confirmado: queda fuera de la cartera y sus fechas vuelven a quedar abiertas para los demás.
api.post('/djs/:id/cancelled', (req, res) => {
  if (!get('SELECT 1 AS x FROM djs WHERE id = ?', id(req))) return notFound(res);
  tx(() => {
    run('UPDATE djs SET removed = 1, visible = 0 WHERE id = ?', id(req));
    run("UPDATE gigs SET status = 'abierta', dj_id = NULL WHERE dj_id = ? AND status = 'cubierta' AND date >= date('now')", id(req));
    run("UPDATE bookings SET dj_id = NULL WHERE dj_id = ? AND date >= date('now')", id(req));
    run('DELETE FROM applications WHERE dj_id = ? AND gig_id IN (SELECT id FROM gigs WHERE date >= date(\'now\'))', id(req));
  });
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
  return { id: g.id, date: g.date, start: g.start, end: g.end, note: g.note, place: g.place, people: g.people, fromTerranea: Boolean(g.ext_ref), rateOverride: g.rate, status: g.status, hours, rate, total: rate ? Math.round(hours * rate) : null, applicants, dj };
}

api.get('/gigs', (_req, res) => {
  const hourly = hourlyRate();
  res.json(all('SELECT * FROM gigs ORDER BY date').map((g) => gigView(g, hourly)));
});

const dateTaken = (date, except = 0) => get('SELECT 1 AS x FROM gigs WHERE date = ? AND id != ?', date, except);

api.post('/gigs', (req, res) => {
  const g = gigSchema.parse(req.body);
  if (dateTaken(g.date)) return res.status(409).json({ error: 'date_taken' });
  run('INSERT INTO gigs (date, start, end, note, place, people, rate) VALUES (?,?,?,?,?,?,?)', g.date, g.start, g.end, g.note, g.place, g.people, g.rate);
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
  run('UPDATE gigs SET date=?, start=?, end=?, note=?, place=?, people=?, rate=?, status=? WHERE id=?', g.date, g.start, g.end, g.note, g.place, g.people, g.rate, status, id(req));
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

// ── Números: ingresos y gastos cargados a mano, más los cachés de los DJ confirmados ──
const entrySchema = z.object({ date: isoDate, concept: z.string().trim().min(1).max(120), category: z.string().trim().min(1).max(40), amount: z.coerce.number().int().min(1).max(1_000_000_000), kind: z.enum(['gasto', 'ingreso']) });
api.get('/ledger', (_req, res) => res.json(all('SELECT id, date, concept, category, amount, kind FROM expenses ORDER BY date DESC, id DESC')));
api.post('/ledger', (req, res) => {
  const e = entrySchema.parse(req.body);
  run('INSERT INTO expenses (date, concept, category, amount, kind) VALUES (?,?,?,?,?)', e.date, e.concept, e.category, e.amount, e.kind);
  res.status(201).json({ ok: true });
});
api.delete('/ledger/:id', (req, res) => { run('DELETE FROM expenses WHERE id = ?', id(req)); res.json({ ok: true }); });

api.get('/accounting', (_req, res) => {
  const hourly = hourlyRate();
  const months = {};
  const m = (d) => (months[d.slice(0, 7)] ||= { month: d.slice(0, 7), income: 0, expenses: 0, fees: 0 });
  for (const e of all('SELECT date, amount, kind FROM expenses')) m(e.date)[e.kind === 'ingreso' ? 'income' : 'expenses'] += e.amount;
  let pending = 0;
  for (const g of all("SELECT date, start, end, rate FROM gigs WHERE status = 'cubierta'")) {
    const rate = g.rate ?? hourly;
    const fee = rate ? Math.round(eventHours(g.start, g.end) * rate) : 0;
    m(g.date).fees += fee;
    if (g.date >= todayISO()) pending += fee;
  }
  const rows = Object.values(months).sort((a, b) => b.month.localeCompare(a.month));
  const sum = (k) => rows.reduce((a, r) => a + r[k], 0);
  const income = sum('income'), expenses = sum('expenses'), fees = sum('fees');
  res.json({ months: rows, income, expenses, fees, pending, balance: income - expenses - fees, withoutRate: all("SELECT 1 FROM gigs WHERE status = 'cubierta' AND rate IS NULL").length > 0 && !hourly });
});

// ── Visitas (estadísticas propias, sin cookies) ──
api.get('/metrics', (req, res) => {
  const days = Math.min(Math.max(Number(req.query.days) || 30, 1), 365);
  const today = todayISO();
  const from = new Date(new Date(`${today}T12:00:00Z`).getTime() - (days - 1) * 86_400_000).toISOString().slice(0, 10);
  const n = (event) => get('SELECT COUNT(*) AS n FROM metrics WHERE day >= ? AND event = ?', from, event).n;
  const perDay = Object.fromEntries(all("SELECT day, COUNT(*) AS n FROM metrics WHERE day >= ? AND event = 'visit' GROUP BY day", from).map((r) => [r.day, r.n]));
  const series = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(new Date(`${today}T12:00:00Z`).getTime() - i * 86_400_000).toISOString().slice(0, 10);
    series.push({ day: d, visits: perDay[d] || 0 });
  }
  const group = (col, event) => all(`SELECT COALESCE(${col}, 'n/d') AS name, COUNT(*) AS n FROM metrics WHERE day >= ? AND event = ? GROUP BY 1 ORDER BY n DESC LIMIT 8`, from, event);
  res.json({
    days, visits: n('visit'), people: get("SELECT COUNT(DISTINCT day || visitor) AS n FROM metrics WHERE day >= ? AND event = 'visit'", from).n,
    signups: n('signup'), instagram: n('instagram'), finca: n('finca'), series,
    origins: group('origin', 'visit'), devices: group('device', 'visit'), langs: group('lang', 'visit'),
    since: get('SELECT MIN(day) AS d FROM metrics')?.d || null,
  });
});

export default api;
