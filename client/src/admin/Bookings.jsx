import { useCallback, useEffect, useState } from 'react';
import { longDate, money, timeRange, todayISO } from '@shared/constants.js';
import { api } from '../api.js';
import { Plus } from 'lucide-react';
import ChatBox from '../components/ChatBox.jsx';

const STATUS = { pendiente: 'Pendiente', confirmada: 'Confirmada', rechazada: 'Rechazada', cancelada: 'Cancelada', desplazada: 'Desplazada por Terranea' };
const FILTERS = [['pendiente', 'Pendientes'], ['confirmada', 'Confirmadas'], ['todas', 'Todas']];
const wa = (phone) => { const n = phone.replace(/\D/g, ''); return n ? `https://wa.me/${n.length <= 10 ? `549${n.replace(/^0/, '')}` : n}` : ''; };
const blank = { company: '', contact: '', phone: '', email: '', date: '', start: '20:00', end: '01:00', venue: 'otro', place: '', guests: '', note: '', price: '' };

function Card({ b, djs, reload, onError }) {
  const [price, setPrice] = useState(b.price ?? '');
  const put = (body) => api(`/admin/bookings/${b.id}`, 'PUT', body).then(reload).catch((e) => (e.status === 409 ? window.alert('Ese DJ ya tiene otra reserva confirmada ese día.') : onError(e)));
  const del = () => window.confirm(`¿Eliminar la reserva de ${b.company}? No se puede deshacer.`) && api(`/admin/bookings/${b.id}`, 'DELETE').then(reload).catch(onError);
  return (
    <article className="panel booking">
      <div className="gig-head"><h3 className="date">{b.company}</h3><span className={`badge ${b.status}`}>{STATUS[b.status]}</span></div>
      <p className="tags">{longDate(b.date)} · {timeRange(b.start, b.end)}</p>
      <p>{[b.place, b.guests ? `${b.guests} invitados` : '', b.source === 'web' ? 'Pedida por la web' : 'Cargada a mano'].filter(Boolean).join(' · ')}</p>
      {b.note && <p className="hint">{b.note}</p>}
      <p className="contact-row">
        {b.contact && <span>{b.contact}</span>}
        {b.phone && <><a className="btn small" href={wa(b.phone)} target="_blank" rel="noopener noreferrer">WhatsApp</a><a href={`tel:${b.phone.replace(/[^\d+]/g, '')}`}>{b.phone}</a></>}
        {b.email && <a href={`mailto:${b.email}`}>{b.email}</a>}
      </p>
      <div className="booking-tools">
        <label>DJ asignado
          <select value={b.dj_id || ''} onChange={(e) => put({ djId: e.target.value ? Number(e.target.value) : null })}>
            <option value="">Sin asignar</option>
            {djs.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </label>
        <label>Precio acordado
          <input type="number" min="0" inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value)} onBlur={() => String(price) !== String(b.price ?? '') && put({ price: price === '' ? null : Number(price) })} />
        </label>
      </div>
      {b.price ? <p><strong>{money(b.price)}</strong> acordados</p> : null}
      {b.rating && <p>Puntuación al DJ: <strong>{'★'.repeat(b.rating.score)}{'☆'.repeat(5 - b.rating.score)}</strong>{b.rating.comment ? ` · ${b.rating.comment}` : ''}</p>}
      <details className="chat-det"><summary>Conversación con {b.contact || b.company}</summary><ChatBox base={`/admin/chat/booking/${b.id}`} mine empty="Sin mensajes todavía. Lo que escribas le llega a su chat privado y le avisamos por correo." onError={onError} /></details>
      <div className="row-actions">
        {b.status !== 'confirmada' && <button type="button" className="btn small" onClick={() => put({ status: 'confirmada' })}>Confirmar</button>}
        {b.status === 'pendiente' && <button type="button" className="link" onClick={() => put({ status: 'rechazada' })}>Rechazar</button>}
        {b.status === 'confirmada' && <button type="button" className="link" onClick={() => put({ status: 'cancelada' })}>Cancelar</button>}
        {(b.status === 'rechazada' || b.status === 'cancelada' || b.status === 'desplazada') && <button type="button" className="link" onClick={() => put({ status: 'pendiente' })}>Reabrir</button>}
        <button type="button" className="link" onClick={del}>Eliminar</button>
      </div>
    </article>
  );
}

export default function Bookings({ onError, onSeen }) {
  const [list, setList] = useState(null);
  const [djs, setDjs] = useState([]);
  const [filter, setFilter] = useState('pendiente');
  const [form, setForm] = useState(null);
  const reload = useCallback(() => Promise.all([api('/admin/bookings'), api('/admin/djs')]).then(([b, d]) => { setList(b); setDjs(d.filter((x) => x.visible)); }).catch(onError), [onError]);
  useEffect(() => { reload().then(() => onSeen?.()); }, [reload, onSeen]);
  if (!list) return null;
  const shown = list.filter((b) => filter === 'todas' || b.status === filter || (filter === 'pendiente' && b.status === 'desplazada'));
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const save = async (e) => {
    e.preventDefault();
    try {
      const r = await api('/admin/bookings', 'POST', { ...form, guests: form.guests === '' ? null : Number(form.guests), price: form.price === '' ? null : Number(form.price) });
      if (r.over) window.alert('Ojo: ese día ya hay más eventos que DJs en la cartera.');
      setForm(null);
      setFilter('confirmada');
      reload();
    } catch (err) { if (err.status === 400) window.alert('Revisá los datos: empresa, fecha y horarios son obligatorios.'); else onError(err); }
  };
  return (
    <>
      <div className="row-between"><h1 className="small">Reservas</h1><button type="button" className="btn small" onClick={() => setForm(form ? null : { ...blank, date: todayISO() })}><Plus size={18} /> Nueva</button></div>
      <p className="hint">Pedidos de eventos que llegan por la web y reservas cargadas a mano. Las de Terranea siempre tienen prioridad sobre el calendario.</p>
      {form && (
        <form className="panel" onSubmit={save}>
          <h3>Nueva reserva</h3>
          <label>Empresa o cliente<input required value={form.company} onChange={set('company')} /></label>
          <label>Contacto<input value={form.contact} onChange={set('contact')} /></label>
          <div className="two"><label>Teléfono<input type="tel" value={form.phone} onChange={set('phone')} /></label><label>Correo<input type="email" value={form.email} onChange={set('email')} /></label></div>
          <div className="two"><label>Fecha<input type="date" required value={form.date} onChange={set('date')} /></label><label>Invitados<input type="number" min="0" value={form.guests} onChange={set('guests')} /></label></div>
          <div className="two"><label>Desde<input type="time" required value={form.start} onChange={set('start')} /></label><label>Hasta<input type="time" required value={form.end} onChange={set('end')} /></label></div>
          <label>Lugar<select value={form.venue} onChange={set('venue')}><option value="otro">Otro lugar</option><option value="terranea">Terranea Casa Rural</option></select></label>
          {form.venue === 'otro' && <label>Dirección o nombre del lugar<input value={form.place} onChange={set('place')} /></label>}
          <label>Precio acordado (opcional)<input type="number" min="0" value={form.price} onChange={set('price')} /></label>
          <label>Notas<textarea rows="2" value={form.note} onChange={set('note')} /></label>
          <button type="submit" className="btn">Guardar reserva confirmada</button>
        </form>
      )}
      <div className="chips">{FILTERS.map(([k, l]) => <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)}>{l}{k === 'pendiente' && list.some((b) => b.status === 'pendiente' || b.status === 'desplazada') ? ` (${list.filter((b) => b.status === 'pendiente' || b.status === 'desplazada').length})` : ''}</button>)}</div>
      {shown.length === 0 && <p className="hint">No hay reservas en esta vista.</p>}
      {shown.map((b) => <Card key={b.id} b={b} djs={djs} reload={reload} onError={onError} />)}
    </>
  );
}
