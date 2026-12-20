import { timingSafeEqual } from 'node:crypto';
import express from 'express';
import { z } from 'zod';
import { env } from './config.js';
import { get, run } from './db.js';
import { enforceTerraneaPriority } from './bookings.js';
import { notifyGigCancelled, notifyNewGig } from './push.js';
import { isoDate } from './validation.js';

const api = express.Router();
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

api.use((req, res, next) => {
  const given = Buffer.from(String(req.get('x-integracion-clave') || ''));
  const real = Buffer.from(env.integrationKey);
  if (!env.integrationKey || given.length !== real.length || !timingSafeEqual(given, real)) return res.status(404).json({ error: 'not_found' });
  next();
});

const requestSchema = z.object({
  ref: z.string().trim().min(1).max(60),
  date: isoDate,
  start: time,
  end: time,
  place: z.string().trim().max(160).default(''),
  people: z.coerce.number().int().min(0).max(5000).default(0),
  title: z.string().trim().max(120).default(''),
}).refine((r) => r.start !== r.end, { path: ['end'] });

// Terranea pide un DJ para un evento: queda como una fecha abierta para que los DJs se postulen.
api.post('/request', (req, res) => {
  const r = requestSchema.parse(req.body);
  const note = r.title.slice(0, 200);
  const own = get('SELECT id, status, dj_id AS djId FROM gigs WHERE ext_ref = ?', r.ref);
  const onDate = get('SELECT id, ext_ref AS extRef FROM gigs WHERE date = ?', r.date);
  if (own) {
    if (onDate && onDate.id !== own.id) return res.status(409).json({ error: 'date_taken' });
    const status = own.status === 'cancelada' ? (own.djId ? 'cubierta' : 'abierta') : own.status;
    run('UPDATE gigs SET date=?, start=?, end=?, place=?, people=?, note=?, status=? WHERE id=?', r.date, r.start, r.end, r.place, r.people, note, status, own.id);
    enforceTerraneaPriority(r.date);
    return res.json({ ok: true, id: own.id });
  }
  if (onDate) {
    if (onDate.extRef) return res.status(409).json({ error: 'date_taken' });
    // Ya había una fecha cargada a mano ese día: se completa con el lugar y las personas sin tocar el resto.
    run('UPDATE gigs SET ext_ref=?, place=?, people=? WHERE id=?', r.ref, r.place, r.people, onDate.id);
    enforceTerraneaPriority(r.date);
    return res.json({ ok: true, id: onDate.id, merged: true });
  }
  const id = run('INSERT INTO gigs (date, start, end, note, place, people, ext_ref) VALUES (?,?,?,?,?,?,?)', r.date, r.start, r.end, note, r.place, r.people, r.ref).lastInsertRowid;
  notifyNewGig(r.date, r.place);
  enforceTerraneaPriority(r.date);
  res.status(201).json({ ok: true, id: Number(id) });
});

// Terranea cancela el evento o ya no necesita DJ: la fecha se cancela (si había DJ confirmado, se lo conserva).
api.delete('/request/:ref', (req, res) => {
  const ref = String(req.params.ref).slice(0, 60);
  const g = get('SELECT date, place, status, dj_id AS djId FROM gigs WHERE ext_ref = ?', ref);
  run("UPDATE gigs SET status = 'cancelada' WHERE ext_ref = ?", ref);
  if (g && g.status !== 'cancelada') notifyGigCancelled(g.date, g.place, Boolean(g.djId));
  res.json({ ok: true });
});

export default api;
