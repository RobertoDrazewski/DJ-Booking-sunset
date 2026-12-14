import { useEffect, useState } from 'react';
import { STATUSES, money } from '@shared/constants.js';
import { DICTS } from '@shared/i18n/index.js';
import { api } from '../api.js';

const label = (n) => (n === 'dj_sound' ? 'Sonido completo' : DICTS.es.opt.need[n]);
const margin = (price, cost) => (cost ? Math.round((price / cost - 1) * 100) : 0);

export default function RequestDetail({ id, back, onError }) {
  const [r, setR] = useState(null);
  const [cat, setCat] = useState(null);
  const [items, setItems] = useState([]);
  const [pct, setPct] = useState(30);
  const [price, setPrice] = useState('');
  const [includes, setIncludes] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    Promise.all([api(`/admin/requests/${id}`), api('/admin/catalog')]).then(([req, c]) => {
      setR(req);
      setCat(c);
      if (req.quote) {
        setItems(req.quote.items);
        setPrice(String(req.quote.price));
        setIncludes(req.quote.includes);
        setPct(margin(req.quote.price, req.quote.cost));
      } else {
        const o = DICTS[req.data.lang].opt;
        setIncludes(req.data.needs.map((n) => o.need[n]).join('\n'));
      }
    }).catch(onError);
  }, [id, onError]);

  if (!r || !cat) return <button type="button" className="link" onClick={back}>Volver</button>;

  const cost = items.reduce((s, i) => s + Number(i.cost || 0), 0);
  // Con margen elegido, el precio se recalcula solo; si se escribe el precio, se recalcula el margen.
  const withMargin = (list, p) => String(Math.round(list.reduce((s, i) => s + Number(i.cost || 0), 0) * (1 + p / 100)));
  const update = (list) => { setItems(list); setPrice(withMargin(list, pct)); setMsg(''); };
  const edit = (n, key, v) => update(items.map((i, k) => (k === n ? { ...i, [key]: v } : i)));

  function addProvider(pid) {
    const p = cat.providers.find((x) => x.id === Number(pid));
    if (!p) return;
    const category = cat.categories.find((c) => c.id === p.categoryId)?.name;
    update([...items, { providerId: p.id, description: `${p.name} (${category})`, cost: p.rates[r.data.eventType] ?? 0 }]);
  }

  const addNeed = (n) => update([...items, { providerId: null, description: label(n), cost: cat.baseRates[n] ?? 0 }]);

  async function save(send) {
    if (!items.length || items.some((i) => !i.description.trim())) return setMsg('Agregá al menos un costo, con su descripción.');
    if (send && !Number(price)) return setMsg('Falta el precio final.');
    if (send && !window.confirm(`Enviar la cotización por ${money(Number(price))} a ${r.data.email}?`)) return;
    setBusy(true);
    try {
      const body = { items: items.map((i) => ({ providerId: i.providerId, description: i.description, cost: Number(i.cost || 0) })), price: Number(price || 0), includes };
      await api(`/admin/requests/${id}/${send ? 'send' : 'quote'}`, send ? 'POST' : 'PUT', body);
      if (send) setR({ ...r, status: 'cotizada' });
      setMsg(send ? 'Cotización enviada.' : 'Guardado.');
    } catch (e) {
      if (e.message === 'mail') setMsg('No se pudo enviar el correo. Intentá de nuevo.'); else if (e.message === 'closed') setMsg('Esta solicitud ya fue aceptada o cerrada.'); else onError(e);
    }
    setBusy(false);
  }

  const setStatus = (status) => api(`/admin/requests/${id}`, 'PATCH', { status }).then(() => setR({ ...r, status })).catch(onError);
  const phone = r.data.phone.replace(/\D/g, '');

  return (
    <>
      <button type="button" className="link" onClick={back}>Volver</button>
      <h1 className="small">{r.data.name}</h1>
      <p><a href={`mailto:${r.data.email}`}>{r.data.email}</a> · <a href={`https://wa.me/${phone}`} target="_blank" rel="noreferrer">{r.data.phone}</a> · {r.data.lang.toUpperCase()}</p>
      <label>Estado<select value={r.status} onChange={(e) => setStatus(e.target.value)}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></label>
      <dl>{r.rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>

      <h2>Cotización</h2>
      <label>Sumar de la cartera
        <select value="" onChange={(e) => addProvider(e.target.value)}>
          <option value="">Elegí un proveedor…</option>
          {cat.categories.map((c) => (
            <optgroup key={c.id} label={c.name}>
              {cat.providers.filter((p) => p.categoryId === c.id && p.active).map((p) => <option key={p.id} value={p.id}>{p.name} · {money(p.rates[r.data.eventType] ?? 0)}</option>)}
            </optgroup>
          ))}
        </select>
      </label>
      <div className="chips">
        {r.data.needs.filter((n) => n !== 'dj_only').map((n) => <button key={n} type="button" onClick={() => addNeed(n)}>+ {label(n)}</button>)}
        <button type="button" onClick={() => update([...items, { providerId: null, description: '', cost: '' }])}>+ Otro costo</button>
      </div>
      {items.map((i, n) => (
        <div key={n} className="item">
          <input aria-label="Descripción" placeholder="Descripción" value={i.description} onChange={(e) => edit(n, 'description', e.target.value)} />
          <input aria-label="Costo" placeholder="Costo" type="number" min="0" inputMode="numeric" value={i.cost} onChange={(e) => edit(n, 'cost', e.target.value)} />
          <button type="button" aria-label="Quitar" onClick={() => update(items.filter((_, k) => k !== n))}>✕</button>
        </div>
      ))}
      <div className="two">
        <label>Margen (%)<input type="number" inputMode="numeric" value={pct} onChange={(e) => { setPct(e.target.value); setPrice(withMargin(items, Number(e.target.value))); }} /></label>
        <label>Precio final (ARS)<input type="number" min="0" inputMode="numeric" value={price} onChange={(e) => { setPrice(e.target.value); setPct(margin(Number(e.target.value), cost)); }} /></label>
      </div>
      <p className="hint">Costo {money(cost)} · Ganancia {money(Number(price || 0) - cost)}</p>
      <label>Lo que incluye (lo ve el cliente)<textarea rows="4" maxLength="2000" value={includes} onChange={(e) => setIncludes(e.target.value)} /></label>
      {msg && <p className="accent" role="status">{msg}</p>}
      <div className="actions">
        <button type="button" className="btn ghost" disabled={busy} onClick={() => save(false)}>Guardar</button>
        <button type="button" className="btn" disabled={busy} onClick={() => save(true)}>Enviar al cliente</button>
      </div>
    </>
  );
}
