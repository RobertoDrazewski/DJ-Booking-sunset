import { useCallback, useEffect, useState } from 'react';
import { hoursLabel, longDate, money, timeRange, todayISO } from '@shared/constants.js';
import { api } from '../api.js';

const blank = { date: '', start: '19:00', end: '23:00', note: '', place: '', people: '', rate: '' };

function GigForm({ initial, done, onError }) {
  const [g, setG] = useState(initial);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setG((s) => ({ ...s, [k]: e.target.value }));
  async function save(e) {
    e.preventDefault();
    if (!g.date) return window.alert('Elegí la fecha.');
    if (g.start === g.end) return window.alert('El horario de inicio y de fin no pueden ser iguales.');
    setBusy(true);
    const body = { date: g.date, start: g.start, end: g.end, note: g.note, place: g.place, people: g.people === '' ? null : Number(g.people), rate: g.rate === '' ? null : Number(g.rate) };
    try { await api(`/admin/gigs${g.id ? `/${g.id}` : ''}`, g.id ? 'PUT' : 'POST', body); done(true); } catch (err) { setBusy(false); onError(err); }
  }
  return (
    <form onSubmit={save} className="panel">
      <h3>{g.id ? 'Editar fecha' : 'Nueva fecha'}</h3>
      <label>Fecha<input type="date" min={g.id ? undefined : todayISO()} value={g.date} onChange={set('date')} /></label>
      <div className="two">
        <label>Desde<input type="time" value={g.start} onChange={set('start')} /></label>
        <label>Hasta<input type="time" value={g.end} onChange={set('end')} /></label>
      </div>
      <p className="hint">Solo se paga este horario. El armado y la prueba de sonido no se computan.</p>
      <label>Lugar (opcional)<input maxLength={160} value={g.place} onChange={set('place')} /></label>
      <label>Cantidad de personas (opcional)<input type="number" inputMode="numeric" min="0" value={g.people} onChange={set('people')} /></label>
      <label>Nota (opcional)<input maxLength={200} value={g.note} onChange={set('note')} /></label>
      <label>Tarifa por hora de esta fecha (opcional)<input type="number" inputMode="numeric" min="0" placeholder="Usa la tarifa general" value={g.rate} onChange={set('rate')} /></label>
      <div className="actions"><button type="button" className="btn ghost" onClick={() => done(false)}>Cancelar</button><button type="submit" className="btn" disabled={busy}>Guardar</button></div>
    </form>
  );
}

function Gig({ g, reload, edit, onError }) {
  const run = (p) => p.then(reload).catch(onError);
  const confirm = (id) => run(api(`/admin/gigs/${g.id}/dj`, 'PUT', { djId: id }));
  const remove = () => window.confirm(`¿Eliminar la fecha del ${g.date}? Se borran también sus postulaciones.`) && run(api(`/admin/gigs/${g.id}`, 'DELETE'));
  const cancel = () => run(api(`/admin/gigs/${g.id}`, 'PUT', { date: g.date, start: g.start, end: g.end, note: g.note, place: g.place, people: g.people, rate: g.rateOverride, status: g.status === 'cancelada' ? 'abierta' : 'cancelada' }));
  return (
    <article className="panel gig">
      <div className="gig-head"><h3 className="date">{longDate(g.date)}</h3><span className={`badge ${g.status}`}>{g.status === 'abierta' ? 'Abierta' : g.status === 'cubierta' ? 'Cubierta' : 'Cancelada'}</span></div>
      <p className="tags">{timeRange(g.start, g.end)} · {hoursLabel(g.hours)}</p>
      {g.note && <p>{g.note}</p>}
      {(g.place || g.people != null) && <p className="hint">{[g.place, g.people != null ? `${g.people} personas` : ''].filter(Boolean).join(' · ')}{g.fromTerranea ? ' · pedido por Terranea' : ''}</p>}
      <p>{g.rate ? <>{money(g.rate)} por hora · <strong>{money(g.total)}</strong> en total{g.rateOverride ? ' (tarifa propia)' : ''}</> : <span className="hint">Sin tarifa definida.</span>}</p>
      {g.dj && (
        <p className="ok">Confirmado: <strong>{g.dj.name}</strong> · <a href={`tel:${g.dj.phone.replace(/[^\d+]/g, '')}`}>{g.dj.phone}</a>{' '}
          <button type="button" className="link" onClick={() => confirm(null)}>Reabrir</button></p>
      )}
      {g.status !== 'cancelada' && !g.dj && (
        <>
          <h4>Postulados ({g.applicants.length})</h4>
          {g.applicants.length === 0 && <p className="hint">Todavía no hay postulaciones.</p>}
          {g.applicants.map((a) => (
            <div key={a.id} className="applicant"><span>{a.name}<br /><span className="hint">{a.phone}</span></span><button type="button" className="btn small" onClick={() => confirm(a.id)}>Confirmar</button></div>
          ))}
        </>
      )}
      <div className="row-actions">
        <button type="button" className="link" onClick={() => edit(g)}>Editar</button>
        <button type="button" className="link" onClick={cancel}>{g.status === 'cancelada' ? 'Reabrir fecha' : 'Cancelar fecha'}</button>
        <button type="button" className="link danger" onClick={remove}>Eliminar</button>
      </div>
    </article>
  );
}

export default function Gigs({ onError }) {
  const [gigs, setGigs] = useState(null);
  const [rate, setRate] = useState('');
  const [form, setForm] = useState(null);
  const [saved, setSaved] = useState(false);
  const reload = useCallback(() => api('/admin/gigs').then(setGigs).catch(onError), [onError]);
  useEffect(() => { reload(); api('/admin/settings').then((s) => setRate(s.hourlyRate ?? '')).catch(onError); }, [reload, onError]);
  const saveRate = (e) => {
    e.preventDefault();
    api('/admin/settings', 'PUT', { hourlyRate: rate === '' ? null : Number(rate) }).then(() => { setSaved(true); reload(); }).catch(onError);
  };
  if (!gigs) return null;
  if (form) return <GigForm initial={form} onError={onError} done={(changed) => { setForm(null); if (changed) reload(); }} />;
  const today = todayISO();
  const upcoming = gigs.filter((g) => g.date >= today);
  const past = gigs.filter((g) => g.date < today);
  const edit = (g) => setForm({ id: g.id, date: g.date, start: g.start, end: g.end, note: g.note, place: g.place || '', people: g.people ?? '', rate: g.rateOverride ?? '' });
  return (
    <>
      <h1 className="small">Fechas de sunsets</h1>
      <form onSubmit={saveRate} className="rate">
        <label>Tarifa general por hora (ARS)<input type="number" inputMode="numeric" min="0" value={rate} onChange={(e) => { setRate(e.target.value); setSaved(false); }} /></label>
        <button type="submit" className="btn ghost">{saved ? 'Guardada' : 'Guardar'}</button>
      </form>
      <p><button type="button" className="btn" onClick={() => setForm(blank)}>Agregar fecha</button></p>
      {!upcoming.length && <p className="hint">No hay fechas próximas cargadas.</p>}
      {upcoming.map((g) => <Gig key={g.id} g={g} reload={reload} edit={edit} onError={onError} />)}
      {past.length > 0 && <><h2 className="form-h">Anteriores</h2>{past.map((g) => <Gig key={g.id} g={g} reload={reload} edit={edit} onError={onError} />)}</>}
    </>
  );
}
