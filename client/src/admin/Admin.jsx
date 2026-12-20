import { useCallback, useEffect, useState } from 'react';
import { BRAND } from '@shared/constants.js';
import { api } from '../api.js';
import Install from '../components/Install.jsx';
import Accesos from './Accesos.jsx';
import Alerts from './Alerts.jsx';
import Djs from './Djs.jsx';
import Gigs from './Gigs.jsx';
import Month from './Month.jsx';
import Numbers from './Numbers.jsx';
import Visits from './Visits.jsx';

const TABS = [['month', 'Calendario'], ['gigs', 'Fechas'], ['djs', 'DJs'], ['numbers', 'Números'], ['visits', 'Visitas']];

export default function Admin() {
  const [auth, setAuth] = useState(null);
  const [tab, setTab] = useState('month');
  const [user, setUser] = useState('');
  const [pass, setPass] = useState('');
  const [error, setError] = useState('');
  const [unseen, setUnseen] = useState(0);
  const [role, setRole] = useState('manager');
  useEffect(() => { api('/admin/unseen').then((r) => { setAuth(true); setUnseen(r.count); api('/admin/me').then((m) => setRole(m.role)).catch(() => {}); }).catch(() => setAuth(false)); }, []);
  // El número en el ícono de la app instalada.
  useEffect(() => {
    if (!auth) return;
    if (unseen > 0) navigator.setAppBadge?.(unseen).catch(() => {}); else navigator.clearAppBadge?.().catch(() => {});
  }, [auth, unseen]);
  const seen = useCallback(() => api('/admin/djs/seen', 'POST', {}).then(() => setUnseen(0)).catch(() => {}), []);
  const onError = useCallback((e) => {
    if (e.status === 401) setAuth(false);
    else if (e.status === 409) window.alert('Ya hay una fecha cargada en ese día.');
    else window.alert('No se pudo completar. Revisá los datos e intentá de nuevo.');
  }, []);

  async function login(e) {
    e.preventDefault();
    try { await api('/admin/login', 'POST', { user, password: pass }); setPass(''); setError(''); setAuth(true); api('/admin/unseen').then((r) => setUnseen(r.count)).catch(() => {}); api('/admin/me').then((m) => setRole(m.role)).catch(() => {}); } catch (err) {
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
          <Install />
          <a className="link" href="/">Web</a>
          <button type="button" className="link" onClick={() => api('/admin/logout', 'POST').then(() => setAuth(false))}>Salir</button>
        </div>
      </header>
      <main className="wrap narrow">
        <Alerts />
        {tab === 'accesos' && role === 'super' ? <Accesos onError={onError} /> : tab === 'month' ? <Month onError={onError} /> : tab === 'gigs' ? <Gigs onError={onError} /> : tab === 'numbers' ? <Numbers onError={onError} /> : tab === 'visits' ? <Visits onError={onError} /> : <Djs onError={onError} onSeen={seen} />}
      </main>
      <nav className="tabs">
        {(role === 'super' ? [...TABS, ['accesos', 'Accesos']] : TABS).map(([k, label]) => <button key={k} type="button" aria-pressed={tab === k} onClick={() => { setTab(k); window.scrollTo(0, 0); }}>{label}{k === 'djs' && unseen > 0 && <b className="count">{unseen}</b>}</button>)}
      </nav>
    </div>
  );
}
