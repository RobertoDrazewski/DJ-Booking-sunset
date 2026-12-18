import { useEffect, useState } from 'react';
import { api } from '../api.js';

const key = (b64) => Uint8Array.from(atob(b64.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(b64.length / 4) * 4, '=')), (c) => c.charCodeAt(0));
const supported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

/** Activa los avisos al celular cuando un DJ se da de alta. */
export default function Alerts() {
  const [cfg, setCfg] = useState(null);
  const [on, setOn] = useState(false);
  const [msg, setMsg] = useState('');
  useEffect(() => {
    api('/admin/push/key').then(setCfg).catch(() => {});
    if (supported()) navigator.serviceWorker.ready.then((r) => r.pushManager.getSubscription()).then((s) => setOn(Boolean(s))).catch(() => {});
  }, []);
  if (!cfg?.enabled) return null;

  async function enable() {
    setMsg('');
    try {
      if ((await Notification.requestPermission()) !== 'granted') return setMsg('Los avisos están bloqueados. Activalos desde los ajustes del navegador o de la app.');
      const reg = await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key(cfg.key) });
      await api('/admin/push/subscribe', 'POST', sub.toJSON());
      setOn(true);
      await api('/admin/push/test', 'POST', {});
    } catch { setMsg('No se pudieron activar los avisos en este dispositivo.'); }
  }
  async function disable() {
    const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
    if (sub) { await api('/admin/push/unsubscribe', 'POST', { endpoint: sub.endpoint }).catch(() => {}); await sub.unsubscribe(); }
    setOn(false);
  }

  if (!supported()) return <p className="hint">Para recibir avisos en el iPhone, instalá la app: Compartir, Agregar a inicio, y abrila desde ahí.</p>;
  return (
    <div className="alerts">
      {on ? <><span className="ok">Avisos activados en este dispositivo.</span><button type="button" className="link" onClick={disable}>Desactivar</button></>
        : <button type="button" className="btn ghost small" onClick={enable}>Activar avisos de nuevos DJs</button>}
      {msg && <p className="error">{msg}</p>}
    </div>
  );
}
