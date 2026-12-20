// Estadísticas propias de la web: sin cookies ni datos personales.
const send = (e, l, extra = {}) => {
  try {
    const body = JSON.stringify({ e, l, i: document.documentElement.lang?.slice(0, 2), ...extra });
    if (!navigator.sendBeacon?.('/api/m', new Blob([body], { type: 'application/json' }))) fetch('/api/m', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {});
  } catch { /* sin estadísticas */ }
};
export const track = send;

const originOf = () => {
  const r = document.referrer;
  const u = new URLSearchParams(window.location.search).get('utm_source') || '';
  const t = `${r} ${u}`.toLowerCase();
  if (!r && !u) return 'directo';
  if (/instagram/.test(t)) return 'instagram';
  if (/google|bing|duckduckgo/.test(t)) return 'google';
  if (/whatsapp|wa\.me/.test(t)) return 'whatsapp';
  if (/facebook|fb\.com/.test(t)) return 'facebook';
  if (/terraneacasarural/.test(t)) return 'terranea';
  try { if (r && new URL(r).host === window.location.host) return 'directo'; } catch { /* sigue */ }
  return 'otro';
};

export function startMetrics() {
  if (window.__metrics) return;
  window.__metrics = true;
  if (window.location.pathname.startsWith('/admin')) return;
  send('visit', null, { o: originOf() });
  document.addEventListener('click', (ev) => {
    const a = ev.target.closest?.('a[href]');
    if (!a) return;
    const href = a.getAttribute('href') || '';
    const place = a.closest('[id]')?.id || (a.closest('footer') ? 'footer' : 'web');
    if (href.includes('instagram.com')) send('instagram', place);
    else if (href.includes('terraneacasarural')) send('finca', place);
  }, true);
}
