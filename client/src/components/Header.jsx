import { useState } from 'react';
import { BRAND } from '@shared/constants.js';
import { go } from '../App.jsx';
import { useT } from '../i18n/index.jsx';

export default function Header() {
  const { lang, setLang, langs, dicts } = useT();
  const [logo, setLogo] = useState(true);
  return (
    <header className="top">
      <a className="brand" href="/" onClick={(e) => { e.preventDefault(); go('/'); }}>
        {logo && <img src="/img/isotipo.png" alt="" onError={() => setLogo(false)} />}
        <span>{BRAND}</span>
      </a>
      <div className="langs">
        {langs.map((l) => <button key={l} type="button" aria-pressed={l === lang} onClick={() => setLang(l)}>{dicts[l].label}</button>)}
      </div>
    </header>
  );
}
