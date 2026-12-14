import { useEffect, useState } from 'react';
import { EVENT_TYPES } from '@shared/constants.js';
import { DICTS } from '@shared/i18n/index.js';
import { api } from '../api.js';

const SERVICES = ['dj_sound', 'lights', 'generator', 'freight'];

export default function Rates({ onError }) {
  const [rates, setRates] = useState(null);
  const [msg, setMsg] = useState('');
  useEffect(() => { api('/admin/catalog').then((c) => setRates(c.baseRates)).catch(onError); }, [onError]);
  if (!rates) return null;
  const input = (key, label) => (
    <label key={key} className="rate">{label}
      <input type="number" min="0" inputMode="numeric" value={rates[key] ?? ''} onChange={(e) => { setMsg(''); setRates({ ...rates, [key]: e.target.value }); }} />
    </label>
  );
  const save = (e) => {
    e.preventDefault();
    const body = Object.fromEntries(Object.entries(rates).filter(([, v]) => v !== '').map(([k, v]) => [k, Number(v)]));
    api('/admin/base-rates', 'PUT', body).then(() => setMsg('Guardado.')).catch(onError);
  };
  return (
    <form onSubmit={save}>
      <h1 className="small">Tarifas sugeridas</h1>
      <p className="hint">Valores de partida en pesos, estimados a partir de precios publicados en internet en 2026. Cambialos por los tuyos. Las tarifas por evento se copian a cada DJ nuevo.</p>
      <h2>DJ por tipo de evento</h2>
      {EVENT_TYPES.map((t) => input(t, DICTS.es.opt.event[t]))}
      <h2>Servicios</h2>
      {SERVICES.map((n) => input(n, n === 'dj_sound' ? 'Sonido completo' : DICTS.es.opt.need[n]))}
      {msg && <p className="accent">{msg}</p>}
      <button type="submit" className="btn">Guardar tarifas</button>
    </form>
  );
}
