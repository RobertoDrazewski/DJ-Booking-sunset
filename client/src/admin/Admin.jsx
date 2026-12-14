import { useCallback, useEffect, useState } from 'react';
import { BRAND } from '@shared/constants.js';
import { api } from '../api.js';
import Catalog from './Catalog.jsx';
import Month from './Month.jsx';
import Rates from './Rates.jsx';
import RequestDetail from './RequestDetail.jsx';
import Requests from './Requests.jsx';

const TABS = [['requests', 'Solicitudes'], ['calendar', 'Calendario'], ['catalog', 'Cartera'], ['rates', 'Tarifas']];

export default function Admin() {
  const [auth, setAuth] = useState(null);
  const [tab, setTab] = useState('requests');
  const [open, setOpen] = useState(() => Number(window.location.hash.slice(1)) || 0);
  const [user, setUser] = useState('');
  const [pass, setPass] = useState('');
  const [error, setError] = useState('');
  useEffect(() => { api('/admin/requests').then(() => setAuth(true)).catch(() => setAuth(false)); }, []);
  const expired = useCallback((e) => { if (e.status === 401) setAuth(false); else window.alert('No se pudo completar. Intentá de nuevo.'); }, []);
  const show = (id) => { setOpen(id); window.history.replaceState({}, '', id ? `/admin#${id}` : '/admin'); window.scrollTo(0, 0); };

  async function login(e) {
    e.preventDefault();
    try { await api('/admin/login', 'POST', { user, password: pass }); setPass(''); setError(''); setAuth(true); } catch (err) {
      setError(err.status === 429 ? 'Demasiados intentos. Probá en unos minutos.' : 'Usuario o clave incorrectos.');
    }
  }

  if (auth === null) return null;
  if (!auth) {
    return (
      <main className="wrap narrow center admin">
        <h1 className="small">{BRAND}</h1>
        <form onSubmit={login}>
          <label>Usuario<input autoComplete="username" autoCapitalize="none" value={user} onChange={(e) => setUser(e.target.value)} /></label>
          <label>Clave<input type="password" autoComplete="current-password" value={pass} onChange={(e) => setPass(e.target.value)} /></label>
          {error && <p className="error">{error}</p>}
          <button type="submit" className="btn">Ingresar</button>
        </form>
        <p><a href="/">Volver a la web</a></p>
      </main>
    );
  }
  return (
    <div className="admin">
      <header className="top">
        <span className="brand">{BRAND}</span>
        <div>
          <a className="link" href="/">Web</a>
          <button type="button" className="link" onClick={() => api('/admin/logout', 'POST').then(() => setAuth(false))}>Salir</button>
        </div>
      </header>
      <main className="wrap narrow">
        {open ? <RequestDetail id={open} back={() => show(0)} onError={expired} />
          : tab === 'requests' ? <Requests open={show} onError={expired} />
          : tab === 'calendar' ? <Month open={show} onError={expired} />
          : tab === 'catalog' ? <Catalog onError={expired} />
          : <Rates onError={expired} />}
      </main>
      <nav className="tabs">
        {TABS.map(([k, label]) => <button key={k} type="button" aria-pressed={!open && tab === k} onClick={() => { show(0); setTab(k); }}>{label}</button>)}
      </nav>
    </div>
  );
}
