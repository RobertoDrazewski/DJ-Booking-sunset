import { useEffect, useRef, useState } from 'react';
import { go } from '../App.jsx';
import { api } from '../api.js';
import Header from '../components/Header.jsx';
import Instagram from '../components/Instagram.jsx';
import { WHATSAPP } from '@shared/constants.js';
import Footer from '../components/Footer.jsx';
import Icon from '../components/Icon.jsx';
import { useT } from '../i18n/index.jsx';

function Djs() {
  const { t } = useT();
  const [djs, setDjs] = useState([]);
  const row = useRef(null);
  useEffect(() => { api('/djs').then(setDjs).catch(() => {}); }, []);
  if (!djs.length) return null;
  const move = (n) => row.current.scrollBy({ left: n * row.current.firstChild.offsetWidth, behavior: 'smooth' });
  return (
    <section id="djs" className="wrap">
      <div className="section-head">
        <h2>{t.djs.title}</h2>
        {djs.length > 1 && (
          <div>
            <button type="button" className="round" aria-label={t.djs.prev} onClick={() => move(-1)}><Icon name="left" /></button>
            <button type="button" className="round" aria-label={t.djs.next} onClick={() => move(1)}><Icon name="right" /></button>
          </div>
        )}
      </div>
      <div className="carousel" ref={row}>
        {djs.map((d) => (
          <article key={d.id} className="dj">
            {d.hasPhoto ? <img src={`/api/photo/${d.id}?v=${d.v}`} alt={d.name} loading="lazy" /> : <div className="ph" />}
            <h3>{d.name}</h3>
            {d.styles && <p className="tags">{d.styles}</p>}
            {d.instagram && <Instagram handle={d.instagram} name={d.name} />}
            <p>{d.bio}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

export default function Home() {
  const { t } = useT();
  const book = () => go('/reservar');
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > window.innerHeight * 0.6);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  return (
    <>
      <Header />
      <section className="hero">
        <div className="wrap hero-body">
          <h1>{t.hero.title}</h1>
          <p className="tagline">{t.hero.tagline}</p>
          <p className="lead">{t.hero.lead}</p>
          <div className="hero-actions">
            <button type="button" className="btn" onClick={book}>{t.hero.cta}</button>
            <a className="btn ghost" href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noopener noreferrer">{t.hero.talk}</a>
          </div>
        </div>
        <svg className="ridge" viewBox="0 0 1000 70" preserveAspectRatio="none" aria-hidden="true">
            <defs><linearGradient id="ridge" x1="0" x2="1000" y1="0" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#8e4853" /><stop offset=".55" stopColor="#cf9479" /><stop offset="1" stopColor="#d8d9de" /></linearGradient></defs>
            <path d="M0 52L70 44 120 50 190 24 225 38 285 6 340 36 372 28 430 50 480 46 505 40 525 54 548 16 572 66 598 8 624 60 646 26 668 48 690 36 712 44 760 40 790 50 812 22 838 62 862 30 884 46 930 40 1000 40" />
        </svg>
        <ul className="wrap facts">
          {t.hero.facts.map(([icon, title, text]) => (
            <li key={icon}><Icon name={icon} /><div><strong>{title}</strong><span>{text}</span></div></li>
          ))}
        </ul>
      </section>
      <Djs />
      <section className="wrap">
        <h2>{t.spaces.title}</h2>
        <div className="grid">
          {t.spaces.items.map(([key, title, text]) => (
            <article key={key}>
              <div className="frame"><img className="photo" src={`/img/${key}.jpg`} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.display = 'none'; }} /></div>
              <div className="card"><Icon name={key} /><div><h3>{title}</h3><p>{text}</p></div></div>
            </article>
          ))}
        </div>
      </section>
      <section className="wrap">
        <h2>{t.how.title}</h2>
        <div className="steps">
          {t.how.items.map(([icon, title, text]) => (
            <article key={icon}><div className="card"><Icon name={icon} /><div><h3>{title}</h3><p>{text}</p></div></div></article>
          ))}
        </div>
      </section>
      <Footer />
      {scrolled && <div className="sticky"><button type="button" className="btn" onClick={book}>{t.hero.cta}</button></div>}
    </>
  );
}
