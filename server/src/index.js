import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { ZodError } from 'zod';
import admin from './admin.js';
import { env } from './config.js';
import integration from './integration.js';
import api from './public.js';

const app = express();
app.disable('x-powered-by');
// Detrás del proxy de Coolify.
if (env.prod) app.set('trust proxy', 1);
const CF = 'https://challenges.cloudflare.com';
app.use(helmet({
  crossOriginEmbedderPolicy: false,
  contentSecurityPolicy: { useDefaults: true, directives: { 'script-src': ["'self'", CF], 'frame-src': [CF], 'connect-src': ["'self'", CF], 'img-src': ["'self'", 'data:', 'blob:'], 'upgrade-insecure-requests': env.prod ? [] : null } },
}));
app.use('/api', rateLimit({ windowMs: 15 * 60 * 1000, limit: 600, standardHeaders: true, legacyHeaders: false }));
// El alta de DJ lleva tres fotos.
app.use('/api/djs', express.json({ limit: '4mb' }));
app.use(express.json({ limit: '50kb' }));
app.use('/api/integration', integration);
app.use('/api/admin', admin);
app.use('/api', api);
app.use('/api', (_req, res) => res.status(404).json({ error: 'not_found' }));

const indexFile = join(env.clientDist, 'index.html');
if (existsSync(indexFile)) {
  // Las etiquetas para compartir el enlace usan la dirección real del sitio (SITE_URL).
  const html = readFileSync(indexFile, 'utf8').replaceAll('__SITE_URL__', env.siteUrl);
  // El panel se instala como su propia app (otro manifiesto, abre en /admin).
  const adminHtml = html.replace('/manifest.webmanifest', '/admin.webmanifest');
  app.use(express.static(env.clientDist, { index: false }));
  // Un archivo de /assets que no existe no puede devolver la página: los caches lo guardarían como si fuera el script.
  app.use('/assets', (_req, res) => res.status(404).end());
  app.get('/{*splat}', (req, res) => res.type('html').send(req.path === '/admin' || req.path.startsWith('/admin/') ? adminHtml : html));
}

app.use((err, _req, res, _next) => {
  if (err instanceof ZodError) return res.status(400).json({ error: 'invalid', fields: err.flatten().fieldErrors });
  if (err.status && err.status < 500) return res.status(err.status).json({ error: 'invalid' });
  console.error(err);
  res.status(500).json({ error: 'server' });
});

app.listen(env.port, () => {
  console.log(`API en http://localhost:${env.port}`);
  if (!env.adminPassword) console.log('Falta ADMIN_PASSWORD: el panel no permite ingresar.');
});
