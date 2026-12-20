import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';

export default function Accesos({ onError }) {
  const [users, setUsers] = useState([]);
  const [f, setF] = useState({ user: '', password: '' });
  const [msg, setMsg] = useState('');
  const load = useCallback(() => api('/admin/users').then(setUsers).catch(onError), [onError]);
  useEffect(() => { load(); }, [load]);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));

  const add = async (e) => {
    e.preventDefault();
    setMsg('');
    try {
      await api('/admin/users', 'POST', f);
      setF({ user: '', password: '' });
      setMsg('Acceso creado.');
      load();
    } catch (err) {
      if (err.status === 409) setMsg('Ese usuario ya existe.');
      else if (err.status === 400) setMsg('El usuario lleva de 3 a 30 letras, números, punto o guion, y la clave al menos 10 caracteres.');
      else onError(err);
    }
  };
  const reset = async (u) => {
    const password = window.prompt(`Nueva clave para ${u.user} (mínimo 10 caracteres)`);
    if (!password) return;
    try { await api(`/admin/users/${u.id}/password`, 'PUT', { password }); setMsg(`Clave de ${u.user} actualizada.`); } catch (err) { if (err.status === 400) setMsg('La clave debe tener al menos 10 caracteres.'); else onError(err); }
  };
  const del = (u) => {
    if (!window.confirm(`¿Quitar el acceso de ${u.user}? Deja de poder entrar de inmediato.`)) return;
    api(`/admin/users/${u.id}`, 'DELETE').then(load).catch(onError);
  };

  return (
    <>
      <h1 className="small">Accesos</h1>
      <p className="hint">Las personas con acceso ven y manejan todo el panel, menos esta sección.</p>
      <form className="panel" onSubmit={add}>
        <h3>Nuevo acceso</h3>
        <label>Usuario<input autoCapitalize="none" autoComplete="off" value={f.user} onChange={set('user')} required /></label>
        <label>Clave<input type="password" autoComplete="new-password" minLength={10} value={f.password} onChange={set('password')} required /></label>
        {msg && <p className="hint" role="status">{msg}</p>}
        <button type="submit" className="btn">Crear acceso</button>
      </form>
      <section className="panel">
        <h3>Con acceso</h3>
        {users.length === 0 && <p className="hint">Todavía no hay accesos creados.</p>}
        {users.map((u) => (
          <div key={u.id} className="row-between">
            <strong>{u.user}</strong>
            <span>
              <button type="button" className="link" onClick={() => reset(u)}>Cambiar clave</button>{' '}
              <button type="button" className="link" onClick={() => del(u)}>Quitar</button>
            </span>
          </div>
        ))}
      </section>
    </>
  );
}
