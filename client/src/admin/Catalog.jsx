import { useEffect, useState } from 'react';
import { EVENT_TYPES, igHandle, money } from '@shared/constants.js';
import { DICTS } from '@shared/i18n/index.js';
import { api } from '../api.js';
import Instagram from '../components/Instagram.jsx';

/** Achica la foto en el celular antes de subirla. */
async function shrink(file) {
  const img = await createImageBitmap(file);
  const k = Math.min(1, 1000 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * k);
  c.height = Math.round(img.height * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.84);
}

const blank = (categoryId, rates) => ({
  categoryId, name: '', bio: '', bio_en: '', bio_it: '', styles: '', equipment: '', contact: '', social: '', instagram: '', public: true, active: true,
  rates: Object.fromEntries(EVENT_TYPES.filter((t) => rates[t] != null).map((t) => [t, rates[t]])),
});

function Form({ initial, categories, done, onError }) {
  const [p, setP] = useState(initial);
  const [photo, setPhoto] = useState('');
  const [busy, setBusy] = useState(false);
  const isDj = categories.find((c) => c.id === Number(p.categoryId))?.name === 'DJs';
  const set = (key) => (e) => setP({ ...p, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const field = (key, label, max, area) => <label>{label}{area ? <textarea rows="3" maxLength={max} value={p[key]} onChange={set(key)} /> : <input maxLength={max} value={p[key]} onChange={set(key)} />}</label>;

  async function save(e) {
    e.preventDefault();
    if (!p.name.trim()) return window.alert('Falta el nombre.');
    if (isDj && igHandle(p.instagram) === null) return window.alert('Revisá el Instagram: poné el usuario (@nombre) o el enlace del perfil.');
    setBusy(true);
    const { id, v, hasPhoto, ...body } = p;
    body.categoryId = Number(body.categoryId);
    body.public = isDj && body.public;
    body.rates = Object.fromEntries(Object.entries(body.rates).filter(([, x]) => x !== '').map(([k, x]) => [k, Number(x)]));
    if (photo) body.photo = photo;
    try { await api(`/admin/providers${id ? `/${id}` : ''}`, id ? 'PUT' : 'POST', body); done(); } catch (err) { setBusy(false); onError(err); }
  }

  const remove = () => window.confirm(`¿Eliminar a ${p.name}? No se puede deshacer.`) && api(`/admin/providers/${p.id}`, 'DELETE').then(done).catch(onError);

  return (
    <form onSubmit={save}>
      <button type="button" className="link" onClick={done}>Volver</button>
      <h1 className="small">{p.id ? p.name : 'Nuevo en la cartera'}</h1>
      <label>Categoría<select value={p.categoryId} onChange={set('categoryId')}>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      {field('name', 'Nombre', 100)}
      <label>Foto<input type="file" accept="image/*" onChange={(e) => e.target.files[0] && shrink(e.target.files[0]).then(setPhoto).catch(() => window.alert('No se pudo leer la foto.'))} /></label>
      {(photo || p.hasPhoto) && <img className="preview" alt="" src={photo || `/api/photo/${p.id}?v=${p.v}`} />}
      {isDj && field('styles', 'Estilos', 200)}
      {isDj && field('instagram', 'Instagram (se muestra en la web)', 200)}
      {field('bio', 'Descripción', 800, true)}
      {isDj && (<>
        {field('bio_en', 'Descripción en inglés (opcional)', 800, true)}
        {field('bio_it', 'Descripción en italiano (opcional)', 800, true)}
      </>)}
      {field('equipment', 'Equipo', 1000, true)}
      {field('contact', 'Contacto (solo lo ves vos)', 200)}
      {field('social', 'Otras redes (solo las ves vos)', 200)}
      {isDj && <label className="check"><input type="checkbox" checked={p.public} onChange={set('public')} /> Mostrar en la web (nombre, foto, estilos, descripción e Instagram)</label>}
      <label className="check"><input type="checkbox" checked={p.active} onChange={set('active')} /> Disponible</label>
      <h2>Tarifas (ARS)</h2>
      <p className="hint">Lo que te cobra, según el tipo de evento. Dejá vacío lo que no ofrece.</p>
      {EVENT_TYPES.map((t) => (
        <label key={t} className="rate">{DICTS.es.opt.event[t]}
          <input type="number" min="0" inputMode="numeric" value={p.rates[t] ?? ''} onChange={(e) => setP({ ...p, rates: { ...p.rates, [t]: e.target.value } })} />
        </label>
      ))}
      <div className="actions">
        {p.id && <button type="button" className="btn ghost" onClick={remove}>Eliminar</button>}
        <button type="submit" className="btn" disabled={busy}>Guardar</button>
      </div>
    </form>
  );
}

export default function Catalog({ onError }) {
  const [cat, setCat] = useState(null);
  const [category, setCategory] = useState(0);
  const [editing, setEditing] = useState(null);
  const load = () => api('/admin/catalog').then((c) => { setCat(c); setCategory((x) => x || c.categories[0].id); }).catch(onError);
  useEffect(() => { load(); }, []);
  if (!cat) return null;
  if (editing) return <Form initial={editing} categories={cat.categories} onError={onError} done={() => { setEditing(null); load(); window.scrollTo(0, 0); }} />;
  const addCategory = () => {
    const name = window.prompt('Nombre de la nueva categoría');
    if (name?.trim()) api('/admin/categories', 'POST', { name }).then(load).catch(onError);
  };
  const isDjs = cat.categories.find((c) => c.id === category)?.name === 'DJs';
  // Las tarifas sugeridas precargan solo a los DJs.
  const create = () => { setEditing(blank(category, isDjs ? cat.baseRates : {})); window.scrollTo(0, 0); };
  const edit = (p) => { setEditing(p); window.scrollTo(0, 0); };
  const remove = (p) => window.confirm(`¿Eliminar a ${p.name}? No se puede deshacer.`) && api(`/admin/providers/${p.id}`, 'DELETE').then(load).catch(onError);
  const list = cat.providers.filter((p) => p.categoryId === category);
  return (
    <>
      <h1 className="small">Cartera</h1>
      <div className="chips">
        {cat.categories.map((c) => <button key={c.id} type="button" aria-pressed={c.id === category} onClick={() => setCategory(c.id)}>{c.name}</button>)}
        <button type="button" onClick={addCategory}>+ Categoría</button>
      </div>
      <button type="button" className="btn" onClick={create}>{isDjs ? 'Agregar DJ' : 'Agregar proveedor'}</button>
      {!list.length && <p>Todavía no cargaste nada en esta categoría.</p>}
      {list.map((p) => (
        <article key={p.id} className="row person">
          {p.hasPhoto ? <img src={`/api/photo/${p.id}?v=${p.v}`} alt="" /> : <span className="ph" />}
          <span><strong>{p.name}</strong><br /><span className="hint">{[p.styles, !p.active && 'no disponible', p.public && 'visible en la web', Object.values(p.rates).length > 0 && `desde ${money(Math.min(...Object.values(p.rates)))}`].filter(Boolean).join(' · ')}</span></span>
          <div className="row-actions">
            {p.instagram && <Instagram handle={p.instagram} name={p.name} />}
            <button type="button" className="link" onClick={() => edit(p)}>Editar</button>
            <button type="button" className="link danger" onClick={() => remove(p)}>Eliminar</button>
          </div>
        </article>
      ))}
    </>
  );
}
