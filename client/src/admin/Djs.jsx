import { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { api } from '../api.js';
import ChatBox from '../components/ChatBox.jsx';
import Instagram from '../components/Instagram.jsx';

const when = (s) => new Intl.DateTimeFormat('es-AR', { dateStyle: 'medium', timeZone: 'America/Argentina/Mendoza' }).format(new Date(`${s.replace(' ', 'T')}Z`));

function Detail({ d, reload, onError }) {
  const toggle = () => api(`/admin/djs/${d.id}`, 'PATCH', { visible: !d.visible }).then(reload).catch(onError);
  const cancelled = () => window.confirm(`¿${d.name} canceló un evento confirmado? Queda fuera de la cartera, no podrá postularse y sus fechas próximas vuelven a quedar abiertas para los demás DJs.`) && api(`/admin/djs/${d.id}/cancelled`, 'POST').then(reload).catch(onError);
  const remove = () => window.confirm(`¿Eliminar a ${d.name}? Se borran su ficha, sus fotos y sus postulaciones. No se puede deshacer.`) && api(`/admin/djs/${d.id}`, 'DELETE').then(reload).catch(onError);
  return (
    <div className="detail">
      <div className="mini-photos">{[0, 1, 2].map((i) => <a key={i} href={`/api/dj/${d.id}/photo/${i}`} target="_blank" rel="noopener noreferrer"><img src={`/api/dj/${d.id}/photo/${i}`} alt="" loading="lazy" /></a>)}</div>
      <dl>
        <dt>Teléfono</dt><dd><a href={`tel:${d.phone.replace(/[^\d+]/g, '')}`}>{d.phone}</a></dd>
        <dt>Correo</dt><dd><a href={`mailto:${d.email}`}>{d.email}</a></dd>
        <dt>Potencia</dt><dd>{d.powerW} W</dd>
        <dt>Parlantes</dt><dd>{d.speakers}</dd>
        <dt>Mezcladora / PC</dt><dd>{d.mixer}</dd>
        <dt>Barra propia</dt><dd>{d.ownBooth ? 'Sí' : 'No'}</dd>
        {d.equipmentNotes && <><dt>Otros detalles del equipo</dt><dd className="pre">{d.equipmentNotes}</dd></>}
        {d.styles && <><dt>Estilos</dt><dd>{d.styles}</dd></>}
        <dt>Biografía</dt><dd className="pre">{d.bio}</dd>
        <dt>Puntuación</dt><dd>{d.ratingCount ? `${d.ratingAvg} de 5 · ${d.ratingCount} ${d.ratingCount === 1 ? 'opinión' : 'opiniones'}${d.ratingLow ? ` · ${d.ratingLow} negativa${d.ratingLow === 1 ? '' : 's'}` : ''}` : 'Sin opiniones todavía'}</dd>
        <dt>Código de DJ</dt><dd className="mono">{d.code}</dd>
      </dl>
      <details className="chat-det"><summary>Conversación con {d.name}</summary><ChatBox base={`/admin/chat/dj/${d.id}`} mine empty="Sin mensajes todavía. Lo que escribas le llega a su chat privado y le avisamos por correo." onError={onError} /></details>
      <div className="row-actions">
        {d.instagram && <Instagram handle={d.instagram} name={d.name} />}
        {!d.removed && <button type="button" className="link danger" onClick={cancelled}>Canceló un evento</button>}
        <button type="button" className="link" onClick={toggle}>{d.visible ? 'Ocultar de la web' : 'Mostrar en la web'}</button>
        <button type="button" className="link danger" onClick={remove}>Eliminar</button>
      </div>
    </div>
  );
}

const blank = { name: '', email: '', phone: '', instagram: '', styles: '', bio: '' };

function NewDj({ done, onError }) {
  const [f, setF] = useState(blank);
  const [code, setCode] = useState('');
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const save = async (e) => {
    e.preventDefault();
    try { const r = await api('/admin/djs', 'POST', f); setCode(r.code); done(); } catch (err) {
      if (err.status === 409) window.alert('Ya hay un DJ con ese correo.');
      else if (err.status === 400) window.alert('Revisá los datos: nombre, correo y teléfono son obligatorios.');
      else onError(err);
    }
  };
  if (code) return <div className="panel"><p className="ok">DJ dado de alta y habilitado.</p><p>Código para postularse: <strong className="mono">{code}</strong></p><p className="hint">Pasáselo junto con su correo: con eso se postula a las fechas.</p><button type="button" className="btn small" onClick={() => { setCode(''); setF(blank); done(true); }}>Listo</button></div>;
  return (
    <form className="panel" onSubmit={save}>
      <h3>Alta de DJ</h3>
      <label>Nombre artístico<input required maxLength="60" value={f.name} onChange={set('name')} /></label>
      <div className="two"><label>Correo<input type="email" required value={f.email} onChange={set('email')} /></label><label>Teléfono<input type="tel" required value={f.phone} onChange={set('phone')} /></label></div>
      <div className="two"><label>Instagram (opcional)<input value={f.instagram} onChange={set('instagram')} /></label><label>Estilos (opcional)<input maxLength="120" value={f.styles} onChange={set('styles')} /></label></div>
      <label>Presentación (opcional)<textarea rows="3" maxLength="800" value={f.bio} onChange={set('bio')} /></label>
      <button type="submit" className="btn">Dar de alta y habilitar</button>
    </form>
  );
}

export default function Djs({ onError, onSeen }) {
  const [adding, setAdding] = useState(false);
  const [filter, setFilter] = useState('on');
  const [djs, setDjs] = useState(null);
  const [open, setOpen] = useState(0);
  const reload = useCallback(() => api('/admin/djs').then(setDjs).catch(onError), [onError]);
  // Se muestran los nuevos y recién después se los marca como vistos.
  useEffect(() => { reload().then(() => onSeen()); }, [reload, onSeen]);
  if (!djs) return null;
  const on = djs.filter((d) => d.visible);
  const shown = filter === 'on' ? on : filter === 'off' ? djs.filter((d) => !d.visible) : djs;
  return (
    <>
      <div className="row-between"><h1 className="small">Cartera de DJs</h1><button type="button" className="btn small" onClick={() => setAdding(!adding)}><Plus size={18} /> Alta de DJ</button></div>
      <p className="hint">{djs.length ? `${on.length} habilitados de ${djs.length}. Tocá uno para ver su contacto y su equipo.` : 'Todavía no se registró ningún DJ.'}</p>
      {adding && <NewDj onError={onError} done={(close) => { reload(); if (close) setAdding(false); }} />}
      <div className="chips">{[['on', `Habilitados (${on.length})`], ['off', `Ocultos (${djs.length - on.length})`], ['all', 'Todos']].map(([k, l]) => <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)}>{l}</button>)}</div>
      {!shown.length && <p className="hint">No hay DJs en esta vista.</p>}
      {shown.map((d) => (
        <div key={d.id} className="item-dj">
          <button type="button" className="row person" aria-expanded={open === d.id} onClick={() => setOpen(open === d.id ? 0 : d.id)}>
            <img src={`/api/dj/${d.id}/photo/0`} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} />
            <span><strong>{d.name}</strong><br /><span className="hint">{d.phone} · {when(d.createdAt)}</span></span>
            <span className="badges">
              {!d.seen && <span className="badge nuevo">Nuevo</span>}
              {d.removed ? <span className="badge cancelada">Baja</span> : !d.visible && <span className="badge cancelada">Oculto</span>}
              {d.ratingCount > 0 && <span className="badge solicitada">★ {d.ratingAvg}</span>}
              {d.applications > 0 && <span className="badge solicitada">{d.applications} postul.</span>}
            </span>
          </button>
          {open === d.id && <Detail d={d} reload={reload} onError={onError} />}
        </div>
      ))}
    </>
  );
}
