import '@fontsource/unbounded/300.css';
import '@fontsource/unbounded/400.css';
import '@fontsource/manrope/400.css';
import '@fontsource/manrope/600.css';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';
import { startMetrics } from './metrics.js';

startMetrics();
createRoot(document.getElementById('root')).render(<App />);

if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
