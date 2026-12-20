import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { env } from './config.js';

mkdirSync(dirname(env.dbPath), { recursive: true });
export const db = new DatabaseSync(env.dbPath);
db.exec(`
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS djs (
  id INTEGER PRIMARY KEY, created_at TEXT NOT NULL DEFAULT (datetime('now')),
  name TEXT NOT NULL, email TEXT NOT NULL UNIQUE COLLATE NOCASE, phone TEXT NOT NULL,
  instagram TEXT NOT NULL DEFAULT '', styles TEXT NOT NULL DEFAULT '', bio TEXT NOT NULL,
  power_w INTEGER NOT NULL, speakers TEXT NOT NULL, mixer TEXT NOT NULL,
  own_booth INTEGER NOT NULL DEFAULT 0, equipment_notes TEXT NOT NULL DEFAULT '',
  code TEXT NOT NULL, visible INTEGER NOT NULL DEFAULT 1, seen INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS dj_photos (
  dj_id INTEGER NOT NULL REFERENCES djs(id) ON DELETE CASCADE, pos INTEGER NOT NULL, data BLOB NOT NULL,
  PRIMARY KEY (dj_id, pos)
);
CREATE TABLE IF NOT EXISTS gigs (
  id INTEGER PRIMARY KEY, date TEXT NOT NULL UNIQUE, start TEXT NOT NULL, end TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '', rate INTEGER, status TEXT NOT NULL DEFAULT 'abierta',
  dj_id INTEGER REFERENCES djs(id) ON DELETE SET NULL
);
CREATE TABLE IF NOT EXISTS applications (
  gig_id INTEGER NOT NULL REFERENCES gigs(id) ON DELETE CASCADE,
  dj_id INTEGER NOT NULL REFERENCES djs(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (gig_id, dj_id)
);
CREATE TABLE IF NOT EXISTS push_subs (
  endpoint TEXT PRIMARY KEY, p256dh TEXT NOT NULL, auth TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS admin_users (
  id INTEGER PRIMARY KEY, user TEXT NOT NULL UNIQUE COLLATE NOCASE, password TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS expenses (
  id INTEGER PRIMARY KEY, date TEXT NOT NULL, concept TEXT NOT NULL, category TEXT NOT NULL, amount INTEGER NOT NULL, kind TEXT NOT NULL DEFAULT 'gasto'
);
CREATE TABLE IF NOT EXISTS metrics (
  id INTEGER PRIMARY KEY, day TEXT NOT NULL, event TEXT NOT NULL, place TEXT, visitor TEXT, lang TEXT, origin TEXT, device TEXT
);
CREATE INDEX IF NOT EXISTS idx_metrics_day ON metrics(day, event);
`);

// Migración: las fechas que llegan desde Terranea traen lugar, cantidad de personas y su identificador de origen.
const gigCols = db.prepare('PRAGMA table_info(gigs)').all().map((c) => c.name);
if (!gigCols.includes('place')) db.exec("ALTER TABLE gigs ADD COLUMN place TEXT NOT NULL DEFAULT ''");
if (!gigCols.includes('people')) db.exec('ALTER TABLE gigs ADD COLUMN people INTEGER');
if (!gigCols.includes('ext_ref')) db.exec('ALTER TABLE gigs ADD COLUMN ext_ref TEXT');

export const all = (sql, ...p) => db.prepare(sql).all(...p);
export const get = (sql, ...p) => db.prepare(sql).get(...p);
export const run = (sql, ...p) => db.prepare(sql).run(...p);
export const tx = (fn) => {
  db.exec('BEGIN');
  try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; }
};

/** Tarifa por hora general (ARS), o null si todavía no se definió. */
export const hourlyRate = () => Number(get("SELECT value FROM settings WHERE key = 'hourly_rate'")?.value) || null;
