import { useEffect, useState } from 'react';
import { I18nProvider } from './i18n/index.jsx';
import Admin from './admin/Admin.jsx';
import Chat from './pages/Chat.jsx';
import Home from './pages/Home.jsx';
import Info from './pages/Info.jsx';
import Signup from './pages/Signup.jsx';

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
  if (path.startsWith('/chat/')) return <Chat />;
  return (
    <I18nProvider>{path === '/sumarme' ? <Signup /> : path === '/informacion' ? <Info /> : <Home />}</I18nProvider>
  );
}
