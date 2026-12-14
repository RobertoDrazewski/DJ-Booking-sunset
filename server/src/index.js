import { existsSync } from 'node:fs';
import { join } from 'node:path';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { ZodError } from 'zod';
import admin from './admin.js';
import { env } from './config.js';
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
app.use('/api/admin/providers', express.json({ limit: '3mb' }));
app.use(express.json({ limit: '50kb' }));
app.use('/api/admin', admin);
app.use('/api', api);
app.use('/api', (_req, res) => res.status(404).json({ error: 'not_found' }));

if (existsSync(env.clientDist)) {
  app.use(express.static(env.clientDist));
  app.get('/{*splat}', (_req, res) => res.sendFile(join(env.clientDist, 'index.html')));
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
