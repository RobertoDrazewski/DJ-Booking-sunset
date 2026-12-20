import { useEffect, useState } from 'react';
import { api } from '../api.js';

const ORIGINS = { directo: 'Directo', instagram: 'Instagram', google: 'Buscadores', whatsapp: 'WhatsApp', facebook: 'Facebook', terranea: 'Web de Terranea', otro: 'Otros sitios', 'n/d': 'Sin dato' };
const DEVICES = { celular: 'Celular', computadora: 'Computadora', 'n/d': 'Sin dato' };
const N = (n) => Number(n || 0).toLocaleString('es-AR');
const dmy = (d) => d.split('-').reverse().join('/');

function List({ title, rows, names = {} }) {
  const max = Math.max(1, ...rows.map((r) => r.n));
  return (
    <section className="panel stat-list">
      <h3>{title}</h3>
      {rows.length === 0 ? <p className="hint">Todavía no hay datos.</p> : <ul>{rows.map((r) => <li key={r.name}><span>{names[r.name] || r.name}</span><i style={{ width: `${(r.n / max) * 100}%` }} /><b>{N(r.n)}</b></li>)}</ul>}
    </section>
  );
}

export default function Visits({ onError }) {
  const [days, setDays] = useState(30);
  const [d, setD] = useState(null);
  useEffect(() => { api(`/admin/metrics?days=${days}`).then(setD).catch(onError); }, [days, onError]);
  if (!d) return null;
  const max = Math.max(1, ...d.series.map((s) => s.visits));
  return (
    <>
      <h1 className="small">Visitas</h1>
      <div className="stat-period" role="group" aria-label="Período">
        {[7, 30, 90].map((n) => <button key={n} type="button" className="btn small ghost" aria-pressed={days === n} onClick={() => setDays(n)}>{n} días</button>)}
      </div>
      <p className="hint">Números reales de la web, sin cookies ni datos personales. {d.since ? `Se cuentan desde el ${dmy(d.since)}.` : 'Todavía no se registró ninguna visita.'}</p>
      <div className="stat-kpis">
        {[['Visitas', d.visits], ['Personas distintas', d.people], ['Altas de DJ', d.signups], ['Clics en Instagram', d.instagram], ['Clics hacia Terranea', d.finca]].map(([l, v]) => <div className="panel kpi" key={l}><span className="hint">{l}</span><strong>{N(v)}</strong></div>)}
      </div>
      <section className="panel">
        <h3>Visitas por día</h3>
        <div className="stat-bars" role="img" aria-label="Visitas por día">{d.series.map((s) => <div key={s.day} title={`${dmy(s.day)}: ${s.visits}`}><i style={{ height: `${(s.visits / max) * 100}%` }} /></div>)}</div>
        <p className="hint stat-foot"><span>{dmy(d.series[0].day)}</span><span>Máximo en un día: {N(max)}</span><span>{dmy(d.series.at(-1).day)}</span></p>
      </section>
      <List title="De dónde llegan" rows={d.origins} names={ORIGINS} />
      <List title="Desde qué equipo" rows={d.devices} names={DEVICES} />
      <List title="Idioma de la web" rows={d.langs} />
    </>
  );
}
