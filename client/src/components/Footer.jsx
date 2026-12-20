import { BRAND, FINCA_URL } from '@shared/constants.js';
import { useT } from '../i18n/index.jsx';
import Icon from './Icon.jsx';
import Install from './Install.jsx';

export default function Footer() {
  const { t } = useT();
  return (
    <footer className="wrap">
      <img className="foot-mark" src="/img/isotipo.png" alt="" loading="lazy" />
      <p className="foot-name">{BRAND}</p>
      <p>{t.footer}</p>
      <p><a className="powered" href={FINCA_URL} target="_blank" rel="noopener noreferrer">{t.pitch.finca}</a></p>
      <Install />
      <p><a className="powered" href="/admin"><Icon name="lock" />{t.adminAccess}</a></p>
      <p><a className="powered" href="https://puma-code.com" target="_blank" rel="noopener noreferrer">Un producto de Puma Code</a></p>
    </footer>
  );
}
