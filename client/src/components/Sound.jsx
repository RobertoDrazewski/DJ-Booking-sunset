import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Volume2, VolumeX } from 'lucide-react';
import { attach, levels } from '../audioLevel.js';
import { useT } from '../i18n/index.jsx';

const VOLUME = 0.45;

/** Parlante transparente en la portada: la música arranca apagada y se enciende con un toque. */
export default function Sound() {
  const { t } = useT();
  const audio = useRef(null);
  const fade = useRef(0);
  const [on, setOn] = useState(false);
  const [hero, setHero] = useState(null);
  const onRef = useRef(false);
  onRef.current = on;
  useEffect(() => { setHero(document.querySelector('.hero')); }, []);

  const to = (target, done) => {
    const a = audio.current;
    clearInterval(fade.current);
    let n = 0;
    fade.current = setInterval(() => {
      if (++n > 40) { clearInterval(fade.current); done?.(); return; }
      a.volume = Math.min(1, Math.max(0, a.volume + (target > a.volume ? 0.04 : -0.04)));
      if (Math.abs(a.volume - target) < 0.045) { a.volume = target; clearInterval(fade.current); done?.(); }
    }, 60);
  };
  // En iPhone y varios Android el volumen del <audio> es de solo lectura: ahí no hay fundido.
  const editable = (a) => { const v = a.volume; a.volume = v > 0.5 ? 0.3 : 0.7; const ok = Math.abs(a.volume - v) > 0.05; a.volume = v; return ok; };

  const toggle = async () => {
    const a = audio.current;
    if (!a) return;
    if (on) {
      setOn(false);
      levels.active = false;
      clearInterval(fade.current);
      if (editable(a)) { to(0, () => a.pause()); setTimeout(() => { if (!onRef.current) a.pause(); }, 1200); } else a.pause();
      return;
    }
    try { attach(a); clearInterval(fade.current); a.volume = 0; await a.play(); setOn(true); levels.active = true; to(VOLUME); } catch { setOn(false); }
  };

  useEffect(() => {
    const a = audio.current;
    const onHide = () => { if (document.hidden) a.pause(); else if (onRef.current) a.play().catch(() => {}); };
    document.addEventListener('visibilitychange', onHide);
    return () => { document.removeEventListener('visibilitychange', onHide); clearInterval(fade.current); };
  }, []);

  return (
    <>
      <audio ref={audio} src="/musica.mp3" loop preload="none" />
      {hero && createPortal(
        <button type="button" className={`sound${on ? ' on' : ''}`} onClick={toggle} aria-pressed={on} aria-label={t.sound} title={t.sound}>
          {on ? <Volume2 size={24} strokeWidth={1.5} aria-hidden="true" /> : <VolumeX size={24} strokeWidth={1.5} aria-hidden="true" />}
        </button>, hero)}
    </>
  );
}
