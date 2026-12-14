import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const e = process.env;
const root = (p) => fileURLToPath(new URL(`../../${p}`, import.meta.url));

export const env = {
  prod: e.NODE_ENV === 'production',
  port: Number(e.PORT) || 3001,
  dbPath: e.DB_PATH || root('data/pola.db'),
  clientDist: root('client/dist'),
  siteUrl: (e.SITE_URL || 'http://localhost:5173').replace(/\/$/, ''),
  adminUser: (e.ADMIN_USER || 'pola').toLowerCase(),
  adminPassword: e.ADMIN_PASSWORD || '',
  sessionSecret: e.SESSION_SECRET || randomBytes(32).toString('hex'),
  smtpUser: e.SMTP_USER || '',
  smtpPass: e.SMTP_PASS || '',
  paulaEmail: e.PAULA_EMAIL || e.SMTP_USER || '',
  turnstileSiteKey: e.TURNSTILE_SITE_KEY || '',
  turnstileSecret: e.TURNSTILE_SECRET || '',
};
