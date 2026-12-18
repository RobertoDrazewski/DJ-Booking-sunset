import { BRAND } from '@shared/constants.js';
import { go } from '../App.jsx';
import { LANGS, useT } from '../i18n/index.jsx';

export default function Header() {
  const { code, setCode } = useT();
  return (
    <header className="top">
      <a className="brand" href="/" onClick={(e) => { e.preventDefault(); go('/'); }}>
        <img src="/img/isotipo.png" alt="" />
        <span>{BRAND}</span>
      </a>
      <div className="langs">
        {LANGS.map(([c, label]) => <button key={c} type="button" aria-pressed={c === code} onClick={() => setCode(c)}>{label}</button>)}
      </div>
    </header>
  );
}
