import { createContext, useContext, useEffect, useState } from 'react';
import { DICTS, LANGS } from '@shared/i18n/index.js';

const Ctx = createContext(null);
export const useT = () => useContext(Ctx);

function initial() {
  const fromUrl = new URLSearchParams(window.location.search).get('lang');
  let saved;
  try { saved = localStorage.getItem('lang'); } catch { saved = null; }
  return [fromUrl, saved, navigator.language?.slice(0, 2)].find((l) => LANGS.includes(l)) || 'es';
}

export function I18nProvider({ children }) {
  const [lang, setLang] = useState(initial);
  useEffect(() => {
    document.documentElement.lang = lang;
    try { localStorage.setItem('lang', lang); } catch { /* sin almacenamiento */ }
  }, [lang]);
  return <Ctx.Provider value={{ lang, setLang, t: DICTS[lang], langs: LANGS, dicts: DICTS }}>{children}</Ctx.Provider>;
}
