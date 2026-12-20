import { all, get, run } from './db.js';
import { notifyDisplaced } from './push.js';

/** Cuántos eventos puede haber por día: uno por DJ visible en la cartera (mínimo uno). */
export const capacity = () => Math.max(1, get('SELECT COUNT(*) AS n FROM djs WHERE visible = 1').n);

/** Eventos de un día: fechas pedidas por Terranea o cargadas a mano, más reservas pendientes o confirmadas. */
export const eventsOn = (date, exceptBooking = 0) => get("SELECT COUNT(*) AS n FROM gigs WHERE date = ? AND status != 'cancelada'", date).n
  + get("SELECT COUNT(*) AS n FROM bookings WHERE date = ? AND status IN ('pendiente','confirmada') AND id != ?", date, exceptBooking).n;

export const terraneaOn = (date) => Boolean(get("SELECT 1 AS x FROM gigs WHERE date = ? AND status != 'cancelada' AND ext_ref IS NOT NULL", date));

/** Disponibilidad pública por día: lugares libres y si Terranea tiene el día. */
export function availability(from, to) {
  const cap = capacity();
  const days = {};
  const count = (rows) => { for (const r of rows) days[r.date] = (days[r.date] || 0) + r.n; };
  count(all("SELECT date, COUNT(*) AS n FROM gigs WHERE date BETWEEN ? AND ? AND status != 'cancelada' GROUP BY date", from, to));
  count(all("SELECT date, COUNT(*) AS n FROM bookings WHERE date BETWEEN ? AND ? AND status IN ('pendiente','confirmada') GROUP BY date", from, to));
  const terranea = new Set(all("SELECT date FROM gigs WHERE date BETWEEN ? AND ? AND status != 'cancelada' AND ext_ref IS NOT NULL", from, to).map((r) => r.date));
  return { capacity: cap, days, terranea: [...terranea] };
}

/** Terranea tiene prioridad: si su fecha deja el día sin lugar, se desplazan las reservas todavía pendientes (las confirmadas no se tocan). */
export function enforceTerraneaPriority(date) {
  const cap = capacity();
  let over = eventsOn(date) - cap;
  if (over <= 0) return 0;
  let moved = 0;
  for (const b of all("SELECT id, company FROM bookings WHERE date = ? AND status = 'pendiente' ORDER BY id DESC", date)) {
    if (over <= 0) break;
    run("UPDATE bookings SET status = 'desplazada', seen = 0 WHERE id = ?", b.id);
    notifyDisplaced(b.company, date);
    over -= 1;
    moved += 1;
  }
  return moved;
}
