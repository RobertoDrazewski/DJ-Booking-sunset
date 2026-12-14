export const BRAND = 'Pola DJ Booking';
export const WHATSAPP = '5492616978847';
export const WHATSAPP_LABEL = '+54 9 261 697-8847';
export const TZ = 'America/Argentina/Mendoza';

export const EVENT_TYPES = ['sunset', 'after', 'private_party', 'tasting', 'winery', 'wedding', 'corporate', 'birthday', 'other'];
export const STYLES = ['house', 'deep', 'melodic', 'techno', 'progressive', 'organic', 'downtempo', 'lounge', 'nudisco', 'open'];
export const AMBIENCES = ['chill', 'groove', 'peak', 'journey'];
export const VENUES = ['finca', 'winery', 'rural', 'house', 'hall', 'terrace', 'other'];
export const SETTINGS = ['indoor', 'outdoor', 'both'];
export const TRI = ['yes', 'no', 'unknown'];
export const POWER = ['available', 'generator', 'unknown'];
export const NEEDS = ['dj_sound', 'dj_only', 'lights', 'generator', 'freight'];
export const STATUSES = ['solicitada', 'cotizada', 'aceptada', 'confirmada', 'realizada', 'cancelada'];

export const todayISO = () => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date());
export const money = (n, lang = 'es') => new Intl.NumberFormat(lang === 'es' ? 'es-AR' : lang, { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(n);
export const longDate = (iso, lang = 'es') => new Intl.DateTimeFormat(lang === 'es' ? 'es-AR' : lang, { dateStyle: 'full', timeZone: 'UTC' }).format(new Date(`${iso}T12:00:00Z`));

/** Usuario de Instagram a partir de "@usuario", "usuario" o el enlace del perfil. null si no es válido. */
export function igHandle(value) {
  const v = String(value ?? '').trim().replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, '').replace(/[/?#].*$/, '').replace(/^@/, '');
  return v === '' || /^[A-Za-z0-9._]{1,30}$/.test(v) ? v : null;
}
