import { WHATSAPP } from '@shared/constants.js';
import { useT } from '../i18n/index.jsx';
import Icon from './Icon.jsx';

export default function WhatsApp() {
  const { t } = useT();
  return (
    <a className="wa" href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noopener noreferrer">
      <Icon name="whatsapp" />{t.whatsapp}
    </a>
  );
}

export function WhatsAppFloat() {
  const { t } = useT();
  return (
    <a className="wa-float" href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noopener noreferrer" aria-label={t.whatsapp}>
      <Icon name="whatsapp" />
    </a>
  );
}
