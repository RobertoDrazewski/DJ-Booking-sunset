import { useCallback, useEffect, useMemo, useState } from 'react';
import { hoursLabel, longDate, money, timeRange, todayISO } from '@shared/constants.js';
import { api } from '../api.js';
import Calendar from '../components/Calendar.jsx';

// Calendario mensual de fechas: se ve de un vistazo qué hay abierto, con postulaciones y cubierto, y se elige al DJ desde acá.
export default function Month({ onError }) {
  const [gigs, setGigs] = useState(null);
  const [picked, setPicked] = useState('');
  const reload = useCallback(() => api('/admin/gigs').then(setGigs).catch(onError), [onError]);
  useEffect(() => { reload(); }, [reload]);
  const byDate = useMemo(() => Object.fromEntries((gigs || []).map((g) => [g.date, g])), [gigs]);
  if (!gigs) return null;
  const today = todayISO();
  const upcoming = gigs.filter((g) => g.date >= today && g.status !== 'cancelada');
  const withApps = upcoming.filter((g) => g.status === 'abierta' && g.applicants.length > 0);
  const gig = byDate[picked];
  const confirm = (djId) => api(`/admin/gigs/${gig.id}/dj`, 'PUT', { djId }).then(reload).catch(onError);
  return (
    <>
      <h1 className="small">Calendario</h1>
      <p className="hint">{upcoming.length} fechas por venir · {upcoming.filter((g) => g.status === 'cubierta').length} cubiertas · {withApps.length} con postulaciones para elegir.</p>
      <Calendar lang="es-AR" start={upcoming[0]?.date || today} value={picked} onPick={setPicked}
        day={(date) => {
          const g = byDate[date];
          const cls = g ? `${g.status}${g.status === 'abierta' && g.applicants.length ? ' withapps' : ''}${g.fromTerranea ? ' terranea' : ''}` : '';
          return { disabled: false, className: cls, mark: g?.status === 'abierta', title: g ? `${g.status}${g.applicants.length ? ` · ${g.applicants.length} postulados` : ''}` : undefined };
        }} />
      <p className="legend legend-cal"><span className="sw open" />Abierta <span className="sw withapps" />Con postulados <span className="sw covered" />Cubierta <span className="sw cancel" />Cancelada</p>
      {picked && !gig && <p className="hint">No hay fecha cargada el {longDate(picked)}. Podés agregarla desde la pestaña Fechas.</p>}
      {gig && (
        <article className="panel gig">
          <div className="gig-head"><h3 className="date">{longDate(gig.date)}</h3><span className={`badge ${gig.status}`}>{gig.status === 'abierta' ? 'Abierta' : gig.status === 'cubierta' ? 'Cubierta' : 'Cancelada'}</span></div>
          <p className="tags">{timeRange(gig.start, gig.end)} · {hoursLabel(gig.hours)}</p>
          {(gig.place || gig.people != null) && <p>{[gig.place, gig.people != null ? `${gig.people} personas` : ''].filter(Boolean).join(' · ')}{gig.fromTerranea ? ' · pedido por Terranea' : ''}</p>}
          {gig.note && <p>{gig.note}</p>}
          {gig.rate ? <p><strong>{money(gig.total)}</strong> en total</p> : null}
          {gig.dj && <p className="ok">Confirmado: <strong>{gig.dj.name}</strong> · {gig.dj.phone} <button type="button" className="link" onClick={() => confirm(null)}>Reabrir</button></p>}
          {gig.status === 'abierta' && !gig.dj && (
            <>
              <h4>Postulados ({gig.applicants.length})</h4>
              {gig.applicants.length === 0 && <p className="hint">Todavía no hay postulaciones.</p>}
              {gig.applicants.map((a) => <div key={a.id} className="applicant"><span>{a.name}<br /><span className="hint">{a.phone}</span></span><button type="button" className="btn small" onClick={() => confirm(a.id)}>Confirmar</button></div>)}
            </>
          )}
        </article>
      )}
    </>
  );
}
