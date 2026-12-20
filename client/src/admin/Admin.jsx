import { useCallback, useEffect, useState } from 'react';
import { Bell, CalendarDays, ChartColumn, ClipboardList, Eye, Globe, House, LogOut, Megaphone, Music, Store, Users } from 'lucide-react';
import { BRAND } from '@shared/constants.js';
import { api } from '../api.js';
import Install from '../components/Install.jsx';
import Accesos from './Accesos.jsx';
import Bookings from './Bookings.jsx';
import ClockWeather, { useWeather } from './ClockWeather.jsx';
import Home from './Home.jsx';
import Providers from './Providers.jsx';
import Alerts from './Alerts.jsx';
import Djs from './Djs.jsx';
import Gigs from './Gigs.jsx';
import Month from './Month.jsx';
import Numbers from './Numbers.jsx';
import Visits from './Visits.jsx';

// id, nombre, ícono, nombre corto para la barra de abajo del celular
const TABS = [
  ['home', 'INICIO', House, 'INICIO'], ['bookings', 'RESERVAS', ClipboardList, 'RESERVAS'], ['month', 'CALENDARIO', CalendarDays, 'CALEND.'],
  ['gigs', 'FECHAS', Megaphone, 'FECHAS'], ['djs', 'DJS', Music, 'DJS'], ['providers', 'PROVEEDORES', Store, 'PROVEED.'],
  ['numbers', 'NÚMEROS', ChartColumn, 'NÚMEROS'], ['visits', 'VISITAS', Eye, 'VISITAS'],
];
const ACCESOS = ['accesos', 'ACCESOS', Users, 'ACCESOS'];

export default function Admin() {
  const [auth, setAuth] = useState(null);
  const [tab, setTab] = useState('home');
  const [user, setUser] = useState('');
  const [pass, setPass] = useState('');
  const [error, setError] = useState('');
  const [unseen, setUnseen] = useState(0);
  const [role, setRole] = useState('manager');
  const [me, setMe] = useState('');
  const weather = useWeather();
  useEffect(() => { api('/admin/unseen').then((r) => { setAuth(true); setUnseen(r.count); api('/admin/me').then((m) => { setRole(m.role); setMe(m.user); }).catch(() => {}); }).catch(() => setAuth(false)); }, []);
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
    try { await api('/admin/login', 'POST', { user, password: pass }); setPass(''); setError(''); setAuth(true); api('/admin/unseen').then((r) => setUnseen(r.count)).catch(() => {}); api('/admin/me').then((m) => { setRole(m.role); setMe(m.user); }).catch(() => {}); } catch (err) {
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
  const tabs = role === 'super' ? [...TABS, ACCESOS] : TABS;
  const go = (k) => { setTab(k); window.scrollTo(0, 0); };
  const view = {
    home: <Home weather={weather} go={go} name={me} onError={onError} />,
    bookings: <Bookings onError={onError} onSeen={() => api('/admin/bookings/seen', 'POST', {}).then(() => api('/admin/unseen')).then((r) => setUnseen(r.count)).catch(() => {})} />,
    month: <Month onError={onError} />,
    gigs: <Gigs onError={onError} />,
    djs: <Djs onError={onError} onSeen={seen} />,
    providers: <Providers onError={onError} />,
    numbers: <Numbers onError={onError} />,
    visits: <Visits onError={onError} />,
    accesos: role === 'super' ? <Accesos onError={onError} /> : null,
  }[tab];
  return (
    <div className="admin shell">
      <header className="sh-head">
        <span className="brand"><img src="/img/isotipo.png" alt="" height="30" />{BRAND}</span>
        <ClockWeather weather={weather} />
        <div className="sh-actions">
          <Install />
          <button type="button" className="sh-icon" onClick={() => go('djs')} aria-label="Avisos"><Bell size={24} />{unseen > 0 && <b className="count">{unseen}</b>}</button>
          <span className="sh-me"><span className="sh-avatar">{(me || '?').slice(0, 1).toUpperCase()}</span><span className="sh-name">{me}</span></span>
          <a className="sh-icon" href="/" aria-label="Volver a la web"><Globe size={24} /><span>VOLVER A LA WEB</span></a>
          <button type="button" className="sh-icon" aria-label="Salir" onClick={() => api('/admin/logout', 'POST').then(() => setAuth(false))}><LogOut size={24} /><span>SALIR</span></button>
        </div>
      </header>
      <nav className="sh-nav" aria-label="Herramientas">
        {tabs.map(([k, label, Ico, short]) => (
          <button key={k} type="button" className={tab === k ? 'on' : ''} aria-current={tab === k ? 'page' : undefined} aria-label={label} onClick={() => go(k)}>
            <Ico size={24} /><span className="n-long">{label}</span><span className="n-short">{short}</span>
            {k === 'djs' && unseen > 0 && <b className="count">{unseen}</b>}
          </button>
        ))}
      </nav>
      <main className="sh-main"><div className="wrap narrow">{tab === 'home' ? null : <Alerts />}{view}</div></main>
    </div>
  );
}
