import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { env } from './config.js';
import { get } from './db.js';

const COOKIE = 'session';
const DAYS = 30;
const sign = (v) => createHmac('sha256', env.sessionSecret + env.adminPassword).update(v).digest('base64url');
export const same = (a, b) => timingSafeEqual(createHash('sha256').update(String(a)).digest(), createHash('sha256').update(String(b)).digest());
const options = () => ({ httpOnly: true, sameSite: 'strict', secure: env.prod, path: '/' });

export const hashPassword = (password) => {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${scryptSync(password, salt, 64).toString('hex')}`;
};
const checkPassword = (password, stored) => {
  const [salt, hash] = String(stored).split(':');
  if (!salt || !hash) return false;
  return same(scryptSync(password, salt, 64).toString('hex'), hash);
};

/** Quién está conectado: el super admin (de las variables de entorno) o un encargado del panel. */
export function session(req) {
  const raw = (req.headers.cookie || '').split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`));
  if (!raw || !env.adminPassword) return null;
  const [exp, who, mac] = raw.slice(COOKIE.length + 1).split('.');
  if (!mac || !who || !(Number(exp) > Date.now()) || !same(mac, sign(`${exp}.${who}`))) return null;
  const user = Buffer.from(who, 'base64url').toString();
  if (user === env.adminUser) return { user, role: 'super' };
  // Un acceso borrado deja de valer de inmediato.
  return get('SELECT 1 AS x FROM admin_users WHERE user = ?', user) ? { user, role: 'manager' } : null;
}

export const isAdmin = (req) => Boolean(session(req));

export function requireAdmin(req, res, next) {
  const s = session(req);
  if (!s) return res.status(401).json({ error: 'auth' });
  req.admin = s;
  next();
}

export const requireSuper = (req, res, next) => (req.admin?.role === 'super' ? next() : res.status(403).json({ error: 'forbidden' }));

export function login(req, res) {
  const user = String(req.body?.user || '').trim().toLowerCase();
  const pass = String(req.body?.password || '');
  let ok = false;
  if (env.adminPassword && same(user, env.adminUser)) ok = same(pass, env.adminPassword);
  else {
    const row = get('SELECT password FROM admin_users WHERE user = ?', user);
    // Si el usuario no existe se hace igual el cálculo para no delatarlo por el tiempo de respuesta.
    ok = checkPassword(pass, row?.password || `${'0'.repeat(32)}:${'0'.repeat(128)}`) && Boolean(row);
  }
  if (!ok) return res.status(401).json({ error: 'auth' });
  const exp = String(Date.now() + DAYS * 864e5);
  const who = Buffer.from(user).toString('base64url');
  res.cookie(COOKIE, `${exp}.${who}.${sign(`${exp}.${who}`)}`, { ...options(), maxAge: DAYS * 864e5 });
  res.json({ ok: true });
}

export function logout(_req, res) {
  res.clearCookie(COOKIE, options());
  res.json({ ok: true });
}
