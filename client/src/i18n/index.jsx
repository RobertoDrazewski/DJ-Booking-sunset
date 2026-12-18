import { createContext, useContext, useEffect, useState } from 'react';
import en from '@shared/i18n/en.js';
import es from '@shared/i18n/es.js';

const DICTS = { es, en };
const Ctx = createContext({ t: es, lang: es.locale, code: 'es', setCode: () => {} });
const saved = () => { try { const c = localStorage.getItem('lang'); return c in DICTS ? c : 'es'; } catch { return 'es'; } };

/** Español por defecto; el visitante puede pasar a inglés y se recuerda su elección. */
export function I18nProvider({ children }) {
  const [code, set] = useState(saved);
  useEffect(() => { document.documentElement.lang = code; }, [code]);
  const setCode = (c) => { set(c); try { localStorage.setItem('lang', c); } catch { /* sin almacenamiento */ } };
  return <Ctx.Provider value={{ t: DICTS[code], lang: DICTS[code].locale, code, setCode }}>{children}</Ctx.Provider>;
}

export const useT = () => useContext(Ctx);
export const LANGS = Object.keys(DICTS).map((code) => [code, DICTS[code].label]);
