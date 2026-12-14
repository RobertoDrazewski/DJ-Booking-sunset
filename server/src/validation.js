import { z } from 'zod';
import { AMBIENCES, EVENT_TYPES, NEEDS, POWER, SETTINGS, STYLES, TRI, VENUES, todayISO, igHandle } from '../../shared/constants.js';
import { LANGS } from '../../shared/i18n/index.js';

const text = (max, min = 0) => z.string().trim().min(min).max(max);
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
export const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((d) => !Number.isNaN(Date.parse(d)) && new Date(d).toISOString().startsWith(d));

export const requestSchema = z.object({
  lang: z.enum(LANGS),
  eventType: z.enum(EVENT_TYPES),
  styles: z.array(z.enum(STYLES)).min(1),
  ambience: z.enum(AMBIENCES),
  date: isoDate.refine((d) => d >= todayISO()),
  start: time,
  end: time,
  venue: z.enum(VENUES),
  address: text(200, 3),
  size: text(20),
  setting: z.enum(SETTINGS),
  permit: z.enum(TRI),
  power: z.enum(POWER),
  kw: text(20),
  access: z.enum(TRI),
  accessNote: text(300),
  guests: z.coerce.number().int().min(1).max(10000),
  needs: z.array(z.enum(NEEDS)).min(1),
  notes: text(1500),
  name: text(100, 2),
  email: z.string().trim().email().max(120),
  phone: text(40, 6),
});

const money = z.coerce.number().int().min(0).max(1_000_000_000);
export const quoteSchema = z.object({
  items: z.array(z.object({ providerId: z.number().int().nullable(), description: text(200, 1), cost: money })).min(1).max(40),
  price: money,
  includes: text(2000),
});

export const providerSchema = z.object({
  categoryId: z.coerce.number().int(),
  name: text(100, 1),
  bio: text(800), bio_en: text(800), bio_it: text(800),
  styles: text(200), equipment: text(1000), contact: text(200), social: text(200),
  instagram: text(200).transform((value, ctx) => {
    const handle = igHandle(value);
    if (handle === null) ctx.addIssue({ code: 'custom', message: 'instagram' });
    return handle ?? '';
  }),
  public: z.boolean(), active: z.boolean(),
  rates: z.record(z.enum(EVENT_TYPES), money),
  photo: z.string().max(2_000_000).optional(),
});
