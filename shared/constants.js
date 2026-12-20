// Para cambiar el nombre de la marca: acá, en client/index.html y en client/public/manifest.webmanifest.
export const BRAND = 'Sunset Sessions Mza';
export const FINCA_URL = 'https://terraneacasarural.com.ar/';
/** Diciembre no se toman eventos: esas fechas quedan bloqueadas para reservas. */
export const isBlockedDate = (iso) => String(iso).slice(5, 7) === '12';
export const TZ = 'America/Argentina/Mendoza';
export const MIN_POWER_W = 500;

export const todayISO = () => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date());
export const money = (n, lang = 'es-AR') => new Intl.NumberFormat(lang, { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(n);
export const longDate = (iso, lang = 'es-AR') => new Intl.DateTimeFormat(lang, { dateStyle: 'full', timeZone: 'UTC' }).format(new Date(`${iso}T12:00:00Z`));

const minutes = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
/** Horas del evento; si termina antes de la hora de inicio, cruza la medianoche. */
export const eventHours = (start, end) => ((minutes(end) - minutes(start) + 1440) % 1440) / 60;
export const hoursLabel = (h, lang = 'es-AR') => `${new Intl.NumberFormat(lang, { maximumFractionDigits: 2 }).format(h)} h`;
export const timeRange = (start, end, lang = 'es-AR') => (lang.startsWith('en') ? `${start} to ${end}` : `${start} a ${end} h`);

/** Usuario de Instagram a partir de "@usuario", "usuario" o el enlace del perfil. null si no es válido. */
export function igHandle(value) {
  const v = String(value ?? '').trim().replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, '').replace(/[/?#].*$/, '').replace(/^@/, '');
  return v === '' || /^[A-Za-z0-9._]{1,30}$/.test(v) ? v : null;
}
