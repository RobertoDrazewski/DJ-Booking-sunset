import { useEffect, useState } from 'react';
import { STATUSES, longDate, money } from '@shared/constants.js';
import { DICTS } from '@shared/i18n/index.js';
import { api } from '../api.js';

export default function Requests({ open, onError }) {
  const [list, setList] = useState(null);
  const [status, setStatus] = useState('');
  useEffect(() => { api('/admin/requests').then(setList).catch(onError); }, [onError]);
  if (!list) return null;
  const shown = list.filter((r) => !status || r.status === status);
  const done = list.filter((r) => ['confirmada', 'realizada'].includes(r.status) && r.price != null);
  return (
    <>
      <h1 className="small">Solicitudes</h1>
      {done.length > 0 && <p className="hint">Confirmadas y realizadas: {money(done.reduce((s, r) => s + r.price, 0))} facturado · {money(done.reduce((s, r) => s + r.price - r.cost, 0))} de ganancia</p>}
      <div className="chips">
        <button type="button" aria-pressed={!status} onClick={() => setStatus('')}>todas</button>
        {STATUSES.map((s) => <button key={s} type="button" aria-pressed={status === s} onClick={() => setStatus(s)}>{s}</button>)}
      </div>
      {!shown.length && <p>No hay solicitudes para mostrar.</p>}
      {shown.map((r) => (
        <button key={r.id} type="button" className="row" onClick={() => open(r.id)}>
          <strong>{r.name}</strong><span className={`badge ${r.status}`}>{r.status}</span>
          <span>{DICTS.es.opt.event[r.eventType]} · {longDate(r.date)}</span>
          {r.price != null && <span className="hint">{money(r.price)} · ganancia {money(r.price - r.cost)}</span>}
        </button>
      ))}
    </>
  );
}
