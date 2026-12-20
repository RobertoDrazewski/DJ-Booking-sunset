import * as webpush from 'web-push';
import { env } from './config.js';
import { all, get, run } from './db.js';

export const pushEnabled = Boolean(env.vapidPublic && env.vapidPrivate);
if (pushEnabled) webpush.setVapidDetails(env.vapidSubject, env.vapidPublic, env.vapidPrivate);

export const unseen = () => get('SELECT COUNT(*) AS n FROM chat_messages WHERE from_admin = 0 AND read = 0').n + get('SELECT COUNT(*) AS n FROM djs WHERE seen = 0').n + get("SELECT COUNT(*) AS n FROM bookings WHERE seen = 0 AND status IN ('pendiente','desplazada')").n;

/** Envía un aviso a todos los celulares y navegadores suscriptos. Devuelve cuántos lo recibieron. */
async function broadcast(payload) {
  if (!pushEnabled) return 0;
  const body = JSON.stringify(payload);
  let sent = 0;
  await Promise.all(all('SELECT endpoint, p256dh, auth FROM push_subs').map(async (s) => {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, body, { TTL: 86400 });
      sent += 1;
    } catch (e) {
      if (e.statusCode === 404 || e.statusCode === 410) run('DELETE FROM push_subs WHERE endpoint = ?', s.endpoint);
      else console.error('push', e.statusCode || e.message);
    }
  }));
  return sent;
}

/** Aviso de un alta nueva; nunca hace fallar el alta. */
export function notifyNewDj(name) {
  broadcast({ title: 'Nuevo DJ dado de alta', body: `${name} se registró.`, badge: unseen(), url: '/admin' }).catch((e) => console.error('push', e.message));
}

/** Aviso de una solicitud de DJ que llega desde Terranea. */
export function notifyNewGig(date, place) {
  broadcast({ title: 'Nueva fecha pedida por Terranea', body: `${date}${place ? ` · ${place}` : ''}. Ya está abierta para postulaciones.`, badge: unseen(), url: '/admin' }).catch((e) => console.error('push', e.message));
}

export const pushTest = () => broadcast({ title: 'Avisos activados', body: 'Así te va a llegar cada alta de DJ.', badge: unseen(), url: '/admin' });

/** Un DJ se postuló a una fecha. */
export function notifyApplication(djName, date) {
  broadcast({ title: 'Nueva postulación', body: `${djName} se postuló para el ${date}.`, badge: unseen(), url: '/admin' }).catch((e) => console.error('push', e.message));
}

/** Terranea canceló una fecha que estaba pedida. */
export function notifyGigCancelled(date, place, hadDj) {
  broadcast({ title: 'Fecha cancelada por Terranea', body: `${date}${place ? ` · ${place}` : ''}.${hadDj ? ' Tenía un DJ confirmado: avisale.' : ''}`, badge: unseen(), url: '/admin' }).catch((e) => console.error('push', e.message));
}

/** Llegó una reserva de un cliente por la web. */
export function notifyNewBooking(company, date) {
  broadcast({ title: 'Nueva reserva de evento', body: `${company} pide DJ para el ${date}.`, badge: unseen(), url: '/admin' }).catch((e) => console.error('push', e.message));
}

/** Terranea pidió un día que tenía una reserva pendiente: la reserva queda desplazada. */
export function notifyDisplaced(company, date) {
  broadcast({ title: 'Reserva desplazada por Terranea', body: `${company} (${date}) quedó desplazada: avisale para ofrecerle otra fecha.`, badge: unseen(), url: '/admin' }).catch((e) => console.error('push', e.message));
}

/** Un cliente o un DJ escribió en su chat. */
export function notifyChat(name) {
  broadcast({ title: 'Mensaje nuevo', body: `${name} te escribió en el chat.`, badge: unseen(), url: '/admin' }).catch((e) => console.error('push', e.message));
}
