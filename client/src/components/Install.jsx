import { useEffect, useState } from 'react';
import { useT } from '../i18n/index.jsx';
import Icon from './Icon.jsx';

let prompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  prompt = e;
  window.dispatchEvent(new Event('installready'));
});

export default function Install() {
  const { t } = useT();
  const [ready, setReady] = useState(Boolean(prompt));
  useEffect(() => {
    const on = () => setReady(true);
    window.addEventListener('installready', on);
    return () => window.removeEventListener('installready', on);
  }, []);
  if (!ready) return null;
  const install = async () => {
    await prompt.prompt();
    prompt = null;
    setReady(false);
  };
  return (
    <button type="button" className="btn ghost install" onClick={install}><Icon name="download" />{t.install}</button>
  );
}
