import { useEffect, useState } from 'react';
import { I18nProvider } from './i18n/index.jsx';
import { WhatsAppFloat } from './components/WhatsApp.jsx';
import Admin from './admin/Admin.jsx';
import Home from './pages/Home.jsx';
import Quote from './pages/Quote.jsx';
import Reserve from './pages/Reserve.jsx';

export const go = (path) => {
  window.history.pushState({}, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
  window.scrollTo(0, 0);
};

export default function App() {
  const [path, setPath] = useState(window.location.pathname);
  useEffect(() => {
    const onPop = () => setPath(window.location.pathname);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  if (path.startsWith('/admin')) return <Admin />;
  const token = /^\/cotizacion\/([\w-]+)/.exec(path)?.[1];
  return (
    <I18nProvider>
      {token ? <Quote token={token} /> : path === '/reservar' ? <Reserve /> : <Home />}
      <WhatsAppFloat />
    </I18nProvider>
  );
}
