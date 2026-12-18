import { useEffect, useState } from 'react';

export async function api(path, method = 'GET', body) {
  const res = await fetch(`/api${path}`, { method, headers: body ? { 'Content-Type': 'application/json' } : undefined, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || 'server'), { status: res.status, fields: data.fields });
  return data;
}

let config;
/** Configuración pública (clave del captcha). */
export function useConfig() {
  const [c, setC] = useState(null);
  useEffect(() => {
    config ||= api('/config').catch(() => ({ turnstileSiteKey: '' }));
    config.then(setC);
  }, []);
  return c;
}

/** Achica una foto en el celular antes de subirla: JPEG de hasta 1100 px. */
export async function shrink(file) {
  const img = await createImageBitmap(file);
  const k = Math.min(1, 1100 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * k);
  c.height = Math.round(img.height * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  for (const q of [0.82, 0.68, 0.52]) {
    const url = c.toDataURL('image/jpeg', q);
    if (url.length < 800_000) return url;
  }
  throw new Error('big');
}

export const store = {
  read() { try { return JSON.parse(localStorage.getItem('dj') || 'null'); } catch { return null; } },
  write(v) { try { localStorage.setItem('dj', JSON.stringify(v)); } catch { /* sin almacenamiento */ } },
};
