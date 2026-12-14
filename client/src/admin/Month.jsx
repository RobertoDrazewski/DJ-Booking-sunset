import { useEffect, useState } from 'react';
import { longDate, todayISO } from '@shared/constants.js';
import { DICTS } from '@shared/i18n/index.js';
import { api } from '../api.js';
import Calendar from '../components/Calendar.jsx';

export default function Month({ open, onError }) {
  const [data, setData] = useState(null);
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState('');
  const load = () => Promise.all([api('/admin/requests'), api('/admin/blocks')]).then(([requests, blocks]) => setData({ requests, blocks: Object.fromEntries(blocks.map((b) => [b.date, b.note])) })).catch(onError);
  useEffect(() => { load(); }, []);
  if (!data) return null;
  const on = (d) => data.requests.filter((r) => r.date === d && r.status !== 'cancelada');
  const blocked = date in data.blocks;
  const toggle = () => api(`/admin/blocks/${date}`, blocked ? 'DELETE' : 'PUT', blocked ? undefined : { note }).then(() => { setNote(''); load(); }).catch(onError);
  return (
    <>
      <h1 className="small">Calendario</h1>
      <Calendar lang="es" value={date} start={date} onPick={setDate} day={(d) => ({ className: d in data.blocks ? 'full' : '', mark: on(d).length > 0 })} />
      <p className="accent">{longDate(date)}</p>
      {blocked ? <p>Fecha bloqueada{data.blocks[date] && `: ${data.blocks[date]}`}</p> : <label>Motivo (opcional)<input value={note} maxLength="120" onChange={(e) => setNote(e.target.value)} /></label>}
      <button type="button" className="btn ghost" onClick={toggle}>{blocked ? 'Desbloquear fecha' : 'Bloquear fecha'}</button>
      {on(date).map((r) => (
        <button key={r.id} type="button" className="row" onClick={() => open(r.id)}>
          <strong>{r.name}</strong><span className={`badge ${r.status}`}>{r.status}</span><span>{DICTS.es.opt.event[r.eventType]}</span>
        </button>
      ))}
    </>
  );
}
