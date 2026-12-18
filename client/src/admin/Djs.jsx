import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import Instagram from '../components/Instagram.jsx';

const when = (s) => new Intl.DateTimeFormat('es-AR', { dateStyle: 'medium', timeZone: 'America/Argentina/Mendoza' }).format(new Date(`${s.replace(' ', 'T')}Z`));

function Detail({ d, reload, onError }) {
  const toggle = () => api(`/admin/djs/${d.id}`, 'PATCH', { visible: !d.visible }).then(reload).catch(onError);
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
        <dt>Código de DJ</dt><dd className="mono">{d.code}</dd>
      </dl>
      <div className="row-actions">
        {d.instagram && <Instagram handle={d.instagram} name={d.name} />}
        <button type="button" className="link" onClick={toggle}>{d.visible ? 'Ocultar de la web' : 'Mostrar en la web'}</button>
        <button type="button" className="link danger" onClick={remove}>Eliminar</button>
      </div>
    </div>
  );
}

export default function Djs({ onError, onSeen }) {
  const [djs, setDjs] = useState(null);
  const [open, setOpen] = useState(0);
  const reload = useCallback(() => api('/admin/djs').then(setDjs).catch(onError), [onError]);
  // Se muestran los nuevos y recién después se los marca como vistos.
  useEffect(() => { reload().then(() => onSeen()); }, [reload, onSeen]);
  if (!djs) return null;
  return (
    <>
      <h1 className="small">Cartera de DJs</h1>
      <p className="hint">{djs.length ? `${djs.length} en la base. Tocá uno para ver su contacto y su equipo.` : 'Todavía no se registró ningún DJ.'}</p>
      {djs.map((d) => (
        <div key={d.id} className="item-dj">
          <button type="button" className="row person" aria-expanded={open === d.id} onClick={() => setOpen(open === d.id ? 0 : d.id)}>
            <img src={`/api/dj/${d.id}/photo/0`} alt="" loading="lazy" />
            <span><strong>{d.name}</strong><br /><span className="hint">{d.phone} · {when(d.createdAt)}</span></span>
            <span className="badges">
              {!d.seen && <span className="badge nuevo">Nuevo</span>}
              {!d.visible && <span className="badge cancelada">Oculto</span>}
              {d.applications > 0 && <span className="badge solicitada">{d.applications} postul.</span>}
            </span>
          </button>
          {open === d.id && <Detail d={d} reload={reload} onError={onError} />}
        </div>
      ))}
    </>
  );
}
