import Install from './Install.jsx';
import { WHATSAPP, WHATSAPP_LABEL } from '@shared/constants.js';
import { useT } from '../i18n/index.jsx';
import Icon from './Icon.jsx';

export default function Footer() {
  const { t } = useT();
  return (
    <footer className="wrap">
      <img src="/img/logo-completo.png" alt="Pola DJ Booking" loading="lazy" />
      <section aria-labelledby="contacto">
        <h2 id="contacto">{t.contact}</h2>
        <a className="contact" href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noopener noreferrer">
          <Icon name="whatsapp" />
          <span><strong>WhatsApp</strong><br />{WHATSAPP_LABEL}</span>
        </a>
      </section>
      <Install />
      <p>{t.footer}</p>
      <p><a className="powered" href="/admin"><Icon name="lock" />{t.adminAccess}</a></p>
      <p><a className="powered" href="https://puma-code.com" target="_blank" rel="noopener noreferrer">Powered by Puma Code</a></p>
    </footer>
  );
}
