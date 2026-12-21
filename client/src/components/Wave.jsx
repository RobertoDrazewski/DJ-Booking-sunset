import { useEffect, useRef } from 'react';
import { levels, sample } from '../audioLevel.js';

// Tres líneas de frecuencia, simétricas respecto del centro.
const LINES = [
  { alpha: 1, width: 1.6, amp: 1, freq: 1, speed: 1, band: 'bass' },
  { alpha: 0.45, width: 1, amp: 0.7, freq: 1.45, speed: -0.7, band: 'mid' },
  { alpha: 0.25, width: 1, amp: 0.45, freq: 2.1, speed: 1.35, band: 'high' },
];

export default function Wave() {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w = 0, h = 0, grad, frame = 0, visible = true, mix = 0;

    const draw = (ms) => {
      const time = ms / 1000;
      sample();
      mix += ((levels.active ? 1 : 0) - mix) * 0.08; // pasa suave de la animación libre a la que sigue la música
      const pulse = levels.bass;
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = grad;
      for (const l of LINES) {
        const hit = Math.min(1, levels[l.band]);
        const gain = (1 - mix) + mix * (0.2 + 0.8 * hit);
        ctx.globalAlpha = Math.min(1, l.alpha * ((1 - mix) + mix * (0.7 + 0.6 * hit)));
        ctx.lineWidth = l.width * 1.4 * (1 + mix * Math.min(1, pulse) * 0.9);
        ctx.beginPath();
        for (let x = 0; x <= w + 2; x += 2) {
          const p = x / w - 0.5;
          const envelope = Math.cos(Math.PI * Math.min(Math.abs(p), 0.5)) ** 1.6;
          const beat = 0.75 + 0.25 * Math.sin(time * 1.7 + p * 9);
          const y = Math.sin(p * 46 * l.freq + time * 2.2 * l.speed) * 0.6
            + Math.sin(p * 91 * l.freq - time * 1.3 * l.speed) * 0.25
            + Math.sin(p * 17 * l.freq + time * 0.8) * 0.15;
          const py = h / 2 + y * envelope * (beat * (1 - mix) + mix) * gain * l.amp * (h / 2 - 4);
          if (x) ctx.lineTo(x, py); else ctx.moveTo(x, py);
        }
        ctx.stroke();
      }
    };
    const loop = (ms) => { draw(ms); frame = visible ? requestAnimationFrame(loop) : 0; };
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, 'rgba(142,72,83,0)');
      grad.addColorStop(0.18, '#8e4853');
      grad.addColorStop(0.5, '#e8b9a2');
      grad.addColorStop(0.82, '#8e4853');
      grad.addColorStop(1, 'rgba(142,72,83,0)');
      draw(performance.now());
    };
    const sizes = new ResizeObserver(resize);
    sizes.observe(canvas);
    // Solo anima mientras está en pantalla.
    const seen = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !frame && !still) frame = requestAnimationFrame(loop);
    });
    seen.observe(canvas);
    return () => { visible = false; cancelAnimationFrame(frame); sizes.disconnect(); seen.disconnect(); };
  }, []);
  return <canvas ref={ref} className="wave" aria-hidden="true" />;
}
