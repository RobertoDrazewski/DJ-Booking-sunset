import { useEffect, useState } from 'react';
import { CalendarDays, ClipboardList, Users } from 'lucide-react';
import { longDate, timeRange, todayISO } from '@shared/constants.js';
import { api } from '../api.js';
import { sky, useClock } from './ClockWeather.jsx';

const DAY = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric', timeZone: 'UTC' });

/** Inicio del panel: hora, clima de la finca y lo que hay que atender. */
export default function Home({ weather, go, name, onError }) {
  const t = useClock();
  const [gigs, setGigs] = useState([]);
  const [bookings, setBookings] = useState([]);
  useEffect(() => { Promise.all([api('/admin/gigs'), api('/admin/bookings')]).then(([g, b]) => { setGigs(g); setBookings(b); }).catch(onError); }, [onError]);
  const today = todayISO();
  const pending = bookings.filter((b) => b.status === 'pendiente' || b.status === 'desplazada');
  const withApps = gigs.filter((g) => g.date >= today && g.status === 'abierta' && g.applicants.length > 0);
  const next = [
    ...gigs.filter((g) => g.date >= today && g.status === 'cubierta').map((g) => ({ k: `g${g.id}`, date: g.date, title: g.place || 'Terranea Casa Rural', hours: timeRange(g.start, g.end), tag: g.fromTerranea ? 'Terranea' : 'Fecha' })),
    ...bookings.filter((b) => b.date >= today && b.status === 'confirmada').map((b) => ({ k: `b${b.id}`, date: b.date, title: b.company, hours: timeRange(b.start, b.end), tag: 'Reserva' })),
  ].sort((a, b) => a.date.localeCompare(b.date)).slice(0, 6);
  const now = weather?.now;
  const Ico = now ? sky(now.code)[0] : null;
  return (
    <>
      <h1 className="small">Hola{name ? `, ${name}` : ''}</h1>
      <div className="sh-cards">
        <article className="panel sh-big"><time>{t.hour}</time><p className="hint">{t.day} · Mendoza</p></article>
        {now && (
          <article className="panel sh-big sh-wx">
            <Ico size={44} />
            <div><b>{now.temp}°</b><p className="hint">{sky(now.code)[1]} · viento {now.wind} km/h · humedad {now.humidity}%</p></div>
          </article>
        )}
      </div>
      {weather?.days && (
        <div className="sh-days">
          {weather.days.map((d) => { const [I, label] = sky(d.code); return <article key={d.date} className="panel"><I size={22} /><div><strong>{DAY(d.date)}</strong><p className="hint">{label}</p><p>{d.max}° / {d.min}° · lluvia {d.rain}%</p></div></article>; })}
        </div>
      )}
      <h3 className="sh-h">Para atender</h3>
      <div className="sh-todo">
        <button type="button" className="panel" onClick={() => go('bookings')}><ClipboardList size={28} /><span><strong>{pending.length ? `${pending.length} reservas pendientes` : 'Sin reservas pendientes'}</strong><small className="hint">Pedidos de empresas y clientes</small></span></button>
        <button type="button" className="panel" onClick={() => go('month')}><CalendarDays size={28} /><span><strong>{withApps.length ? `${withApps.length} fechas con postulados` : 'Sin postulaciones nuevas'}</strong><small className="hint">Elegir DJ para cada fecha</small></span></button>
        <button type="button" className="panel" onClick={() => go('djs')}><Users size={28} /><span><strong>Cartera de DJs</strong><small className="hint">Fichas, fotos y equipos</small></span></button>
      </div>
      <h3 className="sh-h">Próximos eventos</h3>
      {!next.length && <p className="hint">Todavía no hay eventos confirmados.</p>}
      {next.map((e) => <article key={e.k} className="panel sh-event"><div><strong>{e.title}</strong><p className="hint">{longDate(e.date)} · {e.hours}</p></div><span className="badge">{e.tag}</span></article>)}
    </>
  );
}
