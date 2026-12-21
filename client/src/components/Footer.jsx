import { BRAND } from '@shared/constants.js';
import { INFO, INFO_LINKS } from '@shared/i18n/info.js';
import { go } from '../App.jsx';
import { useT } from '../i18n/index.jsx';
import Icon from './Icon.jsx';
import Install from './Install.jsx';

export default function Footer() {
  const { t, code } = useT();
  const links = (INFO[code] || INFO.es).links;
  const open = (id) => (e) => { e.preventDefault(); go(`/informacion#${id}`); setTimeout(() => document.getElementById(id)?.scrollIntoView(), 50); };
  return (
    <footer className="foot">
      <div className="wrap foot-grid">
        <nav className="foot-links" aria-label="info">
          {INFO_LINKS.map((id) => <a key={id} href={`/informacion#${id}`} onClick={open(id)}>{links[id]}</a>)}
        </nav>
        <div className="foot-brand">
          <img className="foot-mark" src="/img/isotipo.png" alt="" loading="lazy" />
          <p className="foot-name">{BRAND}</p>
          <p>{t.footer}</p>
        </div>
        <div className="foot-side">
          <Install />
          <a className="powered" href="/admin"><Icon name="lock" />{t.adminAccess}</a>
          <a className="powered" href="https://puma-code.com" target="_blank" rel="noopener noreferrer">Un producto de Puma Code</a>
        </div>
      </div>
    </footer>
  );
}
