import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const e = process.env;
const root = (p) => fileURLToPath(new URL(`../../${p}`, import.meta.url));

export const env = {
  prod: e.NODE_ENV === 'production',
  port: Number(e.PORT) || 3001,
  dbPath: e.DB_PATH || root('data/app.db'),
  clientDist: root('client/dist'),
  siteUrl: (e.SITE_URL || 'http://localhost:5173').replace(/\/$/, ''),
  adminUser: (e.ADMIN_USER || 'admin').toLowerCase(),
  adminPassword: e.ADMIN_PASSWORD || '',
  sessionSecret: e.SESSION_SECRET || randomBytes(32).toString('hex'),
  // Avisos al celular (Web Push). Se generan con: npx web-push generate-vapid-keys
  vapidPublic: e.VAPID_PUBLIC_KEY || '',
  vapidPrivate: e.VAPID_PRIVATE_KEY || '',
  vapidSubject: e.VAPID_SUBJECT || (/^https:/.test(e.SITE_URL || '') ? e.SITE_URL : 'mailto:admin@example.com'),
  // Clave compartida con la web de Terranea (header x-integracion-clave). Vacía = no se aceptan solicitudes de afuera.
  integrationKey: e.INTEGRATION_KEY || '',
  // Correo de la web (Gmail con contraseña de aplicación). Solo se lee acá: no se envía al navegador ni se escribe en logs.
  smtpUser: (e.SMTP_USER || '').trim(),
  smtpPass: (e.SMTP_PASS || '').replace(/\s+/g, ''),
  smtpHost: e.SMTP_HOST || 'smtp.gmail.com',
  turnstileSiteKey: e.TURNSTILE_SITE_KEY || '',
  turnstileSecret: e.TURNSTILE_SECRET || '',
};
