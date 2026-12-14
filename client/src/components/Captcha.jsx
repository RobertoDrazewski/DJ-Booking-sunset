import { useEffect, useRef } from 'react';

let script;
const load = () => (script ||= new Promise((resolve, reject) => {
  const s = document.createElement('script');
  s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
  s.onload = resolve;
  s.onerror = () => { script = undefined; reject(new Error('turnstile')); };
  document.head.appendChild(s);
}));

export default function Captcha({ siteKey, onToken }) {
  const box = useRef(null);
  useEffect(() => {
    let id;
    let gone = false;
    load().then(() => {
      if (!gone) id = window.turnstile.render(box.current, { sitekey: siteKey, theme: 'dark', callback: onToken, 'expired-callback': () => onToken(''), 'error-callback': () => onToken('') });
    }).catch(() => {});
    return () => { gone = true; if (id !== undefined) window.turnstile?.remove(id); };
  }, [siteKey, onToken]);
  return <div ref={box} />;
}
