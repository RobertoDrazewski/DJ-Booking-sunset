import { useCallback, useEffect, useState } from 'react';
import { money, todayISO } from '@shared/constants.js';
import { api } from '../api.js';

const CATS = ['Sonido', 'Equipos', 'Traslados', 'Difusión', 'Impuestos', 'Otros'];
const monthName = (m) => new Date(`${m}-15T12:00:00`).toLocaleDateString('es-AR', { month: 'long', year: 'numeric' });

export default function Numbers({ onError }) {
  const [acc, setAcc] = useState(null);
  const [rows, setRows] = useState([]);
  const [f, setF] = useState({ date: todayISO(), concept: '', category: CATS[0], amount: '', kind: 'gasto' });
  const load = useCallback(() => Promise.all([api('/admin/accounting'), api('/admin/ledger')]).then(([a, l]) => { setAcc(a); setRows(l); }).catch(onError), [onError]);
  useEffect(() => { load(); }, [load]);
  if (!acc) return null;
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const add = async (e) => {
    e.preventDefault();
    try { await api('/admin/ledger', 'POST', { ...f, amount: Number(f.amount) }); setF({ ...f, concept: '', amount: '' }); load(); } catch (err) { onError(err); }
  };
  const del = (id) => api(`/admin/ledger/${id}`, 'DELETE').then(load).catch(onError);
  const max = Math.max(1, ...acc.months.map((m) => Math.max(m.income, m.expenses + m.fees)));
  return (
    <>
      <h1 className="small">Números</h1>
      <div className="stat-kpis">
        {[['Ingresos', acc.income], ['Gastos', acc.expenses], ['Cachés de DJ', acc.fees], ['Resultado', acc.balance], ['Cachés por pagar', acc.pending]].map(([l, v]) => <div className="panel kpi" key={l}><span className="hint">{l}</span><strong className={v < 0 ? 'neg' : ''}>{money(v)}</strong></div>)}
      </div>
      {acc.withoutRate && <p className="hint">Hay fechas cubiertas sin tarifa definida: no suman a los cachés hasta que cargues la tarifa por hora.</p>}
      <section className="panel">
        <h3>Por mes</h3>
        {acc.months.length === 0 && <p className="hint">Todavía no hay movimientos.</p>}
        {acc.months.map((m) => (
          <div key={m.month} className="num-month">
            <div className="row-between"><span style={{ textTransform: 'capitalize' }}>{monthName(m.month)}</span><strong className={m.income - m.expenses - m.fees < 0 ? 'neg' : ''}>{money(m.income - m.expenses - m.fees)}</strong></div>
            <div className="num-bar"><i className="in" style={{ width: `${(m.income / max) * 100}%` }} /></div>
            <div className="num-bar"><i className="out" style={{ width: `${((m.expenses + m.fees) / max) * 100}%` }} /></div>
            <p className="hint">Ingresos {money(m.income)} · Gastos {money(m.expenses)} · Cachés {money(m.fees)}</p>
          </div>
        ))}
      </section>
      <form onSubmit={add} className="panel">
        <h3>Cargar movimiento</h3>
        <div className="two">
          <label>Tipo<select value={f.kind} onChange={set('kind')}><option value="gasto">Gasto</option><option value="ingreso">Ingreso</option></select></label>
          <label>Fecha<input type="date" value={f.date} onChange={set('date')} required /></label>
        </div>
        <label>Concepto<input maxLength={120} value={f.concept} onChange={set('concept')} required /></label>
        <div className="two">
          <label>Categoría<select value={f.category} onChange={set('category')}>{CATS.map((c) => <option key={c}>{c}</option>)}</select></label>
          <label>Monto (ARS)<input type="number" inputMode="numeric" min="1" value={f.amount} onChange={set('amount')} required /></label>
        </div>
        <button type="submit" className="btn" disabled={!f.concept || !f.amount}>Guardar</button>
      </form>
      {rows.map((r) => (
        <div key={r.id} className="panel row-between num-row">
          <span>{r.date.split('-').reverse().join('/')} · {r.concept}<br /><span className="hint">{r.category} · {r.kind === 'ingreso' ? 'Ingreso' : 'Gasto'}</span></span>
          <span><strong className={r.kind === 'gasto' ? 'neg' : ''}>{r.kind === 'gasto' ? '−' : ''}{money(r.amount)}</strong> <button type="button" className="link danger" onClick={() => window.confirm('¿Eliminar este movimiento?') && del(r.id)}>Eliminar</button></span>
        </div>
      ))}
    </>
  );
}
