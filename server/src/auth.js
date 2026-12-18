import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { env } from './config.js';

const COOKIE = 'session';
const DAYS = 30;
const sign = (v) => createHmac('sha256', env.sessionSecret + env.adminPassword).update(v).digest('base64url');
export const same = (a, b) => timingSafeEqual(createHash('sha256').update(String(a)).digest(), createHash('sha256').update(String(b)).digest());
const options = () => ({ httpOnly: true, sameSite: 'strict', secure: env.prod, path: '/' });

export function isAdmin(req) {
  const raw = (req.headers.cookie || '').split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`));
  if (!raw || !env.adminPassword) return false;
  const [exp, mac] = raw.slice(COOKIE.length + 1).split('.');
  return Boolean(mac) && Number(exp) > Date.now() && same(mac, sign(exp));
}

export const requireAdmin = (req, res, next) => (isAdmin(req) ? next() : res.status(401).json({ error: 'auth' }));

export function login(req, res) {
  const user = String(req.body?.user || '').trim().toLowerCase();
  const pass = String(req.body?.password || '');
  if (!env.adminPassword || !same(user, env.adminUser) || !same(pass, env.adminPassword)) return res.status(401).json({ error: 'auth' });
  const exp = String(Date.now() + DAYS * 864e5);
  res.cookie(COOKIE, `${exp}.${sign(exp)}`, { ...options(), maxAge: DAYS * 864e5 });
  res.json({ ok: true });
}

export function logout(_req, res) {
  res.clearCookie(COOKIE, options());
  res.json({ ok: true });
}
