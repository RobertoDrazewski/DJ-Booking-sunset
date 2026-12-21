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
CREATE TABLE IF NOT EXISTS bookings (
  id INTEGER PRIMARY KEY, created_at TEXT NOT NULL DEFAULT (datetime('now')),
  source TEXT NOT NULL DEFAULT 'web', status TEXT NOT NULL DEFAULT 'pendiente',
  company TEXT NOT NULL, contact TEXT NOT NULL DEFAULT '', email TEXT NOT NULL DEFAULT '', phone TEXT NOT NULL DEFAULT '',
  date TEXT NOT NULL, start TEXT NOT NULL, end TEXT NOT NULL,
  venue TEXT NOT NULL DEFAULT 'otro', place TEXT NOT NULL DEFAULT '', guests INTEGER, note TEXT NOT NULL DEFAULT '',
  dj_id INTEGER REFERENCES djs(id) ON DELETE SET NULL, price INTEGER, seen INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_bookings_date ON bookings(date);
CREATE TABLE IF NOT EXISTS providers (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, trade TEXT NOT NULL DEFAULT '', contact TEXT NOT NULL DEFAULT '',
  whatsapp TEXT NOT NULL DEFAULT '', phone TEXT NOT NULL DEFAULT '', email TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS chat_threads (
  token TEXT PRIMARY KEY, kind TEXT NOT NULL, ref_id INTEGER NOT NULL, UNIQUE (kind, ref_id)
);
CREATE TABLE IF NOT EXISTS chat_messages (
  id INTEGER PRIMARY KEY, created_at TEXT NOT NULL DEFAULT (datetime('now')),
  kind TEXT NOT NULL, ref_id INTEGER NOT NULL, from_admin INTEGER NOT NULL, body TEXT NOT NULL, read INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_chat ON chat_messages(kind, ref_id);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS dj_ratings (
  id INTEGER PRIMARY KEY, created_at TEXT NOT NULL DEFAULT (datetime('now')),
  booking_id INTEGER NOT NULL UNIQUE REFERENCES bookings(id) ON DELETE CASCADE,
  dj_id INTEGER NOT NULL REFERENCES djs(id) ON DELETE CASCADE,
  score INTEGER NOT NULL CHECK (score BETWEEN 1 AND 5), comment TEXT NOT NULL DEFAULT ''
);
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
// Un DJ que cancela un evento confirmado queda dado de baja de la cartera.
const djCols = db.prepare('PRAGMA table_info(djs)').all().map((c) => c.name);
if (!djCols.includes('removed')) db.exec('ALTER TABLE djs ADD COLUMN removed INTEGER NOT NULL DEFAULT 0');

export const all = (sql, ...p) => db.prepare(sql).all(...p);
export const get = (sql, ...p) => db.prepare(sql).get(...p);
export const run = (sql, ...p) => db.prepare(sql).run(...p);
export const tx = (fn) => {
  db.exec('BEGIN');
  try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; }
};

/** Tarifa por hora general (ARS), o null si todavía no se definió. */
export const hourlyRate = () => Number(get("SELECT value FROM settings WHERE key = 'hourly_rate'")?.value) || null;

// Proveedores de eventos de la zona de Maipú: se cargan una sola vez; después se editan o se borran desde el panel.
if (!get("SELECT 1 AS x FROM settings WHERE key = 'providers_seeded'")) {
  const seed = [

    ['E.V.J. Group', 'Baños químicos', 'Antártida Argentina 351, Maipú', '5492616730022', '', 'Baños químicos portátiles y módulos VIP para eventos, con desagote en el Gran Mendoza. Datos tomados de su sitio web evjgroup.com.'],
    ['Saniservi', 'Baños químicos', 'Bruno Morón 3433, Coquimbito, Maipú', '5492615687881', '', 'Alquiler de baños químicos para eventos, con servicio de limpieza y mantenimiento. Datos tomados de saniservi.com.'],
    ["Sanit's Cuyo", 'Baños químicos', 'Las Heras y Guaymallén (reparto en el Gran Mendoza)', '5492616796997', '', 'Baños químicos para eventos, con entrega y retiro. Datos tomados de sanitscuyo.com.'],
    ['Makyguchi Sillas Tiffany', 'Mesas y sillas', 'Maipú', '5492613052376', '', 'Alquiler de sillas Tiffany, mobiliario y ambientación. Contacto tomado de su página de Facebook.'],
    ['Banquetes Adamo', 'Mesas y sillas · Equipo de cocina', 'Ozamis 1659, General Gutiérrez, Maipú', '5492616438988', '(0261) 497-2505', 'Alquiler de mesas, sillas, living, vajilla, hornos y calefactores; logística para eventos. Segundo celular 261 691-2255.'],
    ['Gye Banquetes y Living Gabriel', 'Mesas y sillas · Equipo de cocina', 'Usandivaras 833, Maipú', '5492615432933', '(0261) 481-1022', 'Mesas redondas y tablones, sillas, cubresillas, vajilla, hornos y freezers; servicio de banquete hasta 300 personas. Otro celular 261 659-7207.'],
    ['Staff Catering & Servicios', 'Equipo de cocina · Vajilla', 'Loria Oeste 165, Godoy Cruz', '', '(0261) 439-8042', 'Vajilla y equipamiento para fiestas, catering, sonido e iluminación. Teléfono fijo: confirmar por llamada si atienden WhatsApp.'],
    ['El Marquez Eventos', 'Mozos y ayudantes de cocina', 'Adolfo Calle 1910, Guaymallén', '5492615998187', '', 'Catering propio con equipo de cocina y mozos. Contacto tomado de su sitio web elmarquezeventos.com.ar.'],
    ['La Lucía Catering', 'Mozos y ayudantes de cocina', 'Av. Sarmiento 658, Ciudad de Mendoza', '5492615415072', '', 'Catering con staff de cocina y servicio, parrillas en vivo. Consultas por WhatsApp según su sitio lalucia.ar.'],
    ['Newface Personal para Eventos', 'Mozos y ayudantes de cocina', 'Oficina en CABA; personal activo en Mendoza', '5491170500155', '', 'Mozos, bartenders, baristas y sommelier para eventos, con libreta sanitaria y ART. Presupuesto en 24 horas, según newface.com.ar.']
  ];
  for (const [name, trade, contact, whatsapp, phone, note] of seed) run('INSERT INTO providers (name, trade, contact, whatsapp, phone, note) VALUES (?,?,?,?,?,?)', name, trade, contact, whatsapp, phone, note);
  run("INSERT INTO settings (key, value) VALUES ('providers_seeded', '1')");
}
