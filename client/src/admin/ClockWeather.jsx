import { useEffect, useState } from 'react';
import { Cloud, CloudLightning, CloudRain, Snowflake, Sun } from 'lucide-react';
import { TZ } from '@shared/constants.js';
import { api } from '../api.js';

const hour = () => new Date().toLocaleTimeString('es-AR', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false });
const day = () => new Date().toLocaleDateString('es-AR', { timeZone: TZ, weekday: 'short', day: 'numeric', month: 'short' });

/** Código del pronóstico (WMO) a ícono y texto. */
export const sky = (code) => {
  if (code <= 2) return [Sun, code === 0 ? 'Despejado' : 'Poco nublado'];
  if (code === 3 || code === 45 || code === 48) return [Cloud, 'Nublado'];
  if (code >= 71 && code <= 77) return [Snowflake, 'Nieve'];
  if (code >= 95) return [CloudLightning, 'Tormenta'];
  if (code >= 51) return [CloudRain, 'Lluvia'];
  return [Cloud, 'Nublado'];
};

/** Clima de la finca, compartido por el encabezado y el inicio. */
export function useWeather() {
  const [w, setW] = useState(null);
  useEffect(() => {
    let live = true;
    const read = () => api('/admin/weather').then((d) => live && setW(d)).catch(() => {});
    read();
    const id = setInterval(read, 20 * 60 * 1000);
    return () => { live = false; clearInterval(id); };
  }, []);
  return w;
}

export function useClock() {
  const [t, setT] = useState({ hour: hour(), day: day() });
  useEffect(() => { const id = setInterval(() => setT({ hour: hour(), day: day() }), 15000); return () => clearInterval(id); }, []);
  return t;
}

/** Hora de Mendoza y clima de ahora, siempre a la vista en el encabezado. */
export default function ClockWeather({ weather }) {
  const t = useClock();
  const now = weather?.now;
  const Ico = now ? sky(now.code)[0] : null;
  return (
    <div className="sh-clock" aria-label="Hora y clima en Mendoza">
      <span className="sh-time"><time>{t.hour}</time><small>{t.day}</small></span>
      {Ico && <span className="sh-weather"><Ico size={26} /><b>{now.temp}°</b></span>}
    </div>
  );
}
