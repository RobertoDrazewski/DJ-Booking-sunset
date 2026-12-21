import { existsSync, readFileSync, statSync } from 'node:fs';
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
app.use('/api', (_req, res, next) => { res.set('X-Robots-Tag', 'noindex, nofollow'); next(); });
app.use('/api/djs', express.json({ limit: '4mb' }));
app.use(express.json({ limit: '50kb' }));
app.use('/api/integration', integration);
app.use('/api/admin', admin);
app.use('/api', api);
app.use('/api', (_req, res) => res.status(404).json({ error: 'not_found' }));

const indexFile = join(env.clientDist, 'index.html');

// Páginas públicas indexables: cada una con su título, descripción y dirección canónica.
const PAGES = {
  '/': {
    title: 'Sunset Sessions Mza · Booking de DJs y eventos en Mendoza',
    description: 'Productora del underground que conecta DJs con eventos en toda la provincia de Mendoza. Sumate como DJ o planeá tu evento con nosotros.',
  },
  '/informacion': {
    title: 'Información y condiciones · Sunset Sessions Mza',
    description: 'Cómo funciona la contratación de DJs en Mendoza: condiciones para empresas y DJs, cancelaciones, derechos de autor (SADAIC) y preguntas frecuentes.',
  },
  '/sumarme': {
    title: 'Sumate a la cartera de DJs · Sunset Sessions Mza',
    description: 'Registrate como DJ en Sunset Sessions Mza, productora del underground mendocino, y postulate a los eventos de 2027 en adelante en toda la provincia de Mendoza.',
  },
};
const esc = (s) => s.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');

// Los buscadores y las redes leen esto sin ejecutar el sitio: nada depende de JavaScript.
app.get('/robots.txt', (_req, res) => {
  res.type('text/plain').set('Cache-Control', 'public, max-age=3600')
    .send(`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nDisallow: /cotizacion/\nDisallow: /chat/\n\nSitemap: ${env.siteUrl}/sitemap.xml\n`);
});
app.get('/sitemap.xml', (_req, res) => {
  const lastmod = (existsSync(indexFile) ? statSync(indexFile).mtime : new Date()).toISOString().slice(0, 10);
  const urls = Object.keys(PAGES).map((p) => `  <url>\n    <loc>${env.siteUrl}${p === '/' ? '/' : p}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>${p === '/' ? '1.0' : '0.7'}</priority>\n  </url>`).join('\n');
  res.type('application/xml').set('Cache-Control', 'public, max-age=3600')
    .send(`<?xml version="1.0" encoding="UTF-8"?>\n<!-- Sunset Sessions Mza es un producto de Puma Code (https://puma-code.com) -->\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
});

if (existsSync(indexFile)) {
  const raw = readFileSync(indexFile, 'utf8').replaceAll('__SITE_URL__', env.siteUrl);
  const PUMA = { '@type': 'Organization', name: 'Puma Code', url: 'https://puma-code.com' };
  const jsonld = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Organization', '@id': `${env.siteUrl}/#org`, name: 'Sunset Sessions Mza', url: `${env.siteUrl}/`, logo: `${env.siteUrl}/icon-512.png`, image: `${env.siteUrl}/img/og.jpg`, description: 'Productora del underground mendocino que conecta DJs con eventos en toda la provincia de Mendoza.', parentOrganization: PUMA, areaServed: { '@type': 'AdministrativeArea', name: 'Mendoza, Argentina' }, address: { '@type': 'PostalAddress', addressLocality: 'Mendoza', addressRegion: 'Mendoza', addressCountry: 'AR' } },
      { '@type': 'WebSite', '@id': `${env.siteUrl}/#site`, url: `${env.siteUrl}/`, name: 'Sunset Sessions Mza', inLanguage: ['es-AR', 'en'], publisher: { '@id': `${env.siteUrl}/#org` }, creator: PUMA, isPartOf: { '@type': 'WebSite', name: 'Puma Code', url: 'https://puma-code.com' } },
    ],
  }).replaceAll('<', '\\u003c');
  const page = (path) => {
    const p = PAGES[path] || PAGES['/'];
    return raw.replaceAll('__TITLE__', esc(p.title)).replaceAll('__DESCRIPTION__', esc(p.description))
      .replaceAll('__CANONICAL__', `${env.siteUrl}${PAGES[path] ? (path === '/' ? '/' : path) : '/'}`).replace('__JSONLD__', jsonld);
  };
  const pages = Object.fromEntries([...Object.keys(PAGES), '/admin'].map((p) => [p, page(p)]));
  // El panel se instala como su propia app (otro manifiesto, abre en /admin) y no se indexa.
  const adminHtml = pages['/admin'].replace('/manifest.webmanifest', '/admin.webmanifest').replace('content="index, follow, max-image-preview:large"', 'content="noindex, nofollow"');
  app.use(express.static(env.clientDist, { index: false }));
  // Un archivo de /assets que no existe no puede devolver la página: los caches lo guardarían como si fuera el script.
  app.use('/assets', (_req, res) => res.status(404).set('Cache-Control', 'no-store').end());
  app.get('/{*splat}', (req, res) => {
    const path = req.path.length > 1 ? req.path.replace(/\/+$/, '') : req.path;
    if (path === '/admin' || path.startsWith('/admin/')) return res.type('html').set('X-Robots-Tag', 'noindex, nofollow').send(adminHtml);
    if (path.startsWith('/chat/')) return res.type('html').set('X-Robots-Tag', 'noindex, nofollow').send(adminHtml.replace('/admin.webmanifest', '/manifest.webmanifest'));
    if (PAGES[path]) return res.type('html').send(pages[path]);
    // Una dirección que no existe responde 404 (con la portada) y sin indexar: no queda como página duplicada.
    return res.status(404).type('html').set('X-Robots-Tag', 'noindex').send(pages['/']);
  });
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
