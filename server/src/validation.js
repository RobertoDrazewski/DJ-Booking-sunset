import { z } from 'zod';
import { MIN_POWER_W, igHandle } from '../../shared/constants.js';

const text = (max, min = 0) => z.string().trim().min(min).max(max);
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
export const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((d) => !Number.isNaN(Date.parse(d)) && new Date(d).toISOString().startsWith(d));
const email = z.string().trim().toLowerCase().email().max(120);
const money = z.preprocess((v) => (v === '' || v == null ? null : v), z.coerce.number().int().min(0).max(10_000_000).nullable());

export const djSchema = z.object({
  name: text(60, 2),
  email,
  phone: text(40, 6),
  instagram: text(200).transform((value, ctx) => {
    const handle = igHandle(value);
    if (handle === null) ctx.addIssue({ code: 'custom', message: 'instagram' });
    return handle ?? '';
  }),
  styles: text(120),
  bio: text(800, 30),
  powerW: z.coerce.number().int().min(MIN_POWER_W).max(200_000),
  speakers: text(200, 3),
  mixer: text(200, 3),
  ownBooth: z.boolean(),
  equipmentNotes: text(600),
  commit: z.literal(true),
  photos: z.array(z.string().max(900_000)).length(3),
  website: z.string().max(200).optional(), // campo trampa para bots
});

export const applySchema = z.object({ email, code: z.string().trim().toUpperCase().min(4).max(12) });

export const gigSchema = z.object({
  date: isoDate,
  start: time,
  end: time,
  note: text(200),
  place: text(160).default(''),
  people: z.preprocess((v) => (v === '' || v == null ? null : v), z.coerce.number().int().min(0).max(5000).nullable()).default(null),
  rate: money,
  status: z.enum(['abierta', 'cancelada']).optional(),
}).refine((g) => g.start !== g.end, { message: 'time', path: ['end'] });
