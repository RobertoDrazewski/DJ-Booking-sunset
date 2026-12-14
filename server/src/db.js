import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { env } from './config.js';

mkdirSync(dirname(env.dbPath), { recursive: true });
export const db = new DatabaseSync(env.dbPath);
db.exec(`
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS categories (id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE);
CREATE TABLE IF NOT EXISTS providers (
  id INTEGER PRIMARY KEY, category_id INTEGER NOT NULL REFERENCES categories(id), name TEXT NOT NULL,
  bio TEXT NOT NULL DEFAULT '', bio_en TEXT NOT NULL DEFAULT '', bio_it TEXT NOT NULL DEFAULT '',
  styles TEXT NOT NULL DEFAULT '', equipment TEXT NOT NULL DEFAULT '', contact TEXT NOT NULL DEFAULT '', social TEXT NOT NULL DEFAULT '',
  public INTEGER NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 1, photo BLOB, photo_v INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS rates (
  provider_id INTEGER NOT NULL REFERENCES providers(id) ON DELETE CASCADE, event_type TEXT NOT NULL, price INTEGER NOT NULL,
  PRIMARY KEY (provider_id, event_type)
);
CREATE TABLE IF NOT EXISTS base_rates (key TEXT PRIMARY KEY, price INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS requests (
  id INTEGER PRIMARY KEY, created_at TEXT NOT NULL DEFAULT (datetime('now')), status TEXT NOT NULL DEFAULT 'solicitada',
  lang TEXT NOT NULL, date TEXT NOT NULL, event_type TEXT NOT NULL, name TEXT NOT NULL, data TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS quotes (
  request_id INTEGER PRIMARY KEY REFERENCES requests(id) ON DELETE CASCADE, items TEXT NOT NULL, cost INTEGER NOT NULL,
  price INTEGER NOT NULL, includes TEXT NOT NULL DEFAULT '', token TEXT UNIQUE, sent_at TEXT, answered_at TEXT
);
CREATE TABLE IF NOT EXISTS blocks (date TEXT PRIMARY KEY, note TEXT NOT NULL DEFAULT '');
`);

// Las bases creadas antes de sumar Instagram reciben la columna al arrancar.
if (!db.prepare('PRAGMA table_info(providers)').all().some((c) => c.name === 'instagram')) {
  db.exec("ALTER TABLE providers ADD COLUMN instagram TEXT NOT NULL DEFAULT ''");
}

// Categorías iniciales y tarifas sugeridas (editables desde el panel). Solo se cargan la primera vez.
if (!db.prepare('SELECT 1 FROM categories').get()) {
  const cat = db.prepare('INSERT INTO categories (name) VALUES (?)');
  for (const n of ['DJs', 'Sonido', 'Iluminación', 'Grupos electrógenos', 'Fletes']) cat.run(n);
  const rate = db.prepare('INSERT INTO base_rates (key, price) VALUES (?, ?)');
  const suggested = {
    sunset: 200000, after: 200000, private_party: 150000, tasting: 150000, winery: 250000,
    wedding: 400000, corporate: 300000, birthday: 150000, other: 200000,
    dj_sound: 350000, lights: 100000,
  };
  for (const [k, v] of Object.entries(suggested)) rate.run(k, v);
}

export const all = (sql, ...p) => db.prepare(sql).all(...p);
export const get = (sql, ...p) => db.prepare(sql).get(...p);
export const run = (sql, ...p) => db.prepare(sql).run(...p);
export const tx = (fn) => {
  db.exec('BEGIN');
  try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; }
};
