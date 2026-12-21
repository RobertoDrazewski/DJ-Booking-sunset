import { useEffect, useMemo, useRef, useState } from 'react';
import { BRAND, hoursLabel, longDate, money, timeRange, todayISO } from '@shared/constants.js';
import { go } from '../App.jsx';
import { api, store } from '../api.js';
import Calendar from '../components/Calendar.jsx';
import Footer from '../components/Footer.jsx';
import Header from '../components/Header.jsx';
import Icon from '../components/Icon.jsx';
import Instagram from '../components/Instagram.jsx';
import Wave from '../components/Wave.jsx';
import BookEvent from './BookEvent.jsx';
import Sound from '../components/Sound.jsx';
import { useT } from '../i18n/index.jsx';

const join = () => go('/sumarme');

function Cards({ items, className = 'steps' }) {
  return (
    <div className={className}>
      {items.map(([icon, title, text]) => (
        <article key={icon} className="card"><Icon name={icon} /><div><h3>{title}</h3><p>{text}</p></div></article>
      ))}
    </div>
  );
}

function Apply({ gig }) {
  const { t, lang } = useT();
  const saved = store.read();
  const [email, setEmail] = useState(saved?.email || '');
  const [code, setCode] = useState(saved?.code || '');
  const [state, setState] = useState('idle'); // idle | sending | ok | credentials | closed | error
  useEffect(() => setState('idle'), [gig.id]);
  if (gig.status !== 'abierta') return <p className="hint">{t.gigs.closed}</p>;
  async function send(e) {
    e.preventDefault();
    setState('sending');
    try {
      await api(`/gigs/${gig.id}/apply`, 'POST', { email, code });
      store.write({ email, code });
      setState('ok');
    } catch (err) {
      setState(err.status === 403 ? 'credentials' : err.status === 409 ? 'closed' : 'error');
    }
  }
  if (state === 'ok') return <p className="ok" role="status"><Icon name="check" />{t.gigs.ok}</p>;
  const message = { credentials: t.gigs.badCreds, closed: t.gigs.closed, error: t.gigs.error }[state];
  return (
    <form onSubmit={send} noValidate lang={lang}>
      <p className="hint">{t.gigs.applyLead}</p>
      <label>{t.gigs.email}<input type="email" inputMode="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      <label>{t.gigs.code}<input autoCapitalize="characters" autoComplete="off" maxLength={12} required value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} /></label>
      {message && <p className="error" role="alert">{message}</p>}
      <button type="submit" className="btn" disabled={state === 'sending' || !email || !code}>{state === 'sending' ? t.gigs.sending : t.gigs.send}</button>
      <p className="hint">{t.gigs.notYet} <a href="/sumarme" onClick={(e) => { e.preventDefault(); join(); }}>{t.gigs.register}</a>. {t.gigs.lostCode}</p>
    </form>
  );
}

function Gigs() {
  const { t, lang } = useT();
  const [gigs, setGigs] = useState(null);
  const [picked, setPicked] = useState('');
  useEffect(() => { api('/gigs').then(setGigs).catch(() => setGigs([])); }, []);
  const byDate = useMemo(() => Object.fromEntries((gigs || []).map((g) => [g.date, g])), [gigs]);
  const gig = byDate[picked];
  if (!gigs) return null;
  return (
    <section id="fechas" className={gigs.length ? 'wrap split' : 'wrap narrow-sec'}>
      <div className="split-head">
        <h2>{t.gigs.title}</h2>
        <p className="sec-lead">{t.gigs.lead}</p>
      </div>
      {!gigs.length ? <p className="hint center-text">{t.gigs.empty}</p> : (
        <>
          <div className="split-cal"><Calendar lang={lang} start={gigs[0].date} value={picked} onPick={setPicked}
            day={(date) => { const g = byDate[date]; return { disabled: !g, className: g?.status, mark: g?.status === 'abierta', title: g ? t.gigs.status[g.status] : undefined }; }} />
          <p className="legend"><span className="dot open" />{t.gigs.status.abierta} <span className="dot" />{t.gigs.status.cubierta}</p></div>
          <div className="split-body">
          {gig && (
            <div className="panel" aria-live="polite">
              <h3 className="date">{longDate(gig.date, lang)}</h3>
              <p className="tags">{timeRange(gig.start, gig.end, lang)} · {hoursLabel(gig.hours, lang)}</p>
              {gig.note && <p>{gig.note}</p>}
              {(gig.place || gig.people) && <p className="tags">{[gig.place, gig.people ? `${gig.people} ${t.gigs.people}` : ''].filter(Boolean).join(' · ')}</p>}
              <p>{gig.rate ? <>{t.gigs.rate}: <strong>{money(gig.rate, lang)}</strong> {t.gigs.perHour} · <strong>{money(gig.total, lang)}</strong> {t.gigs.total}</> : t.gigs.rateTbd}</p>
              <Apply gig={gig} />
            </div>
          )}
          </div>
        </>
      )}
    </section>
  );
}

function Djs() {
  const { t } = useT();
  const [djs, setDjs] = useState([]);
  const row = useRef(null);
  useEffect(() => { api('/djs').then(setDjs).catch(() => {}); }, []);
  if (!djs.length) return null;
  const move = (dir) => row.current?.scrollBy({ left: dir * row.current.clientWidth * 0.8, behavior: 'smooth' });
  return (
    <section id="djs" className="wrap">
      <h2>{t.djs.title}</h2>
      <div className="carousel-wrap">
        <button type="button" className="car-btn prev" aria-label="‹" onClick={() => move(-1)}><Icon name="left" /></button>
        <div className="carousel" ref={row}>
          {djs.map((d) => <DjCard key={d.id} d={d} />)}
        </div>
        <button type="button" className="car-btn next" aria-label="›" onClick={() => move(1)}><Icon name="right" /></button>
      </div>
    </section>
  );
}

function DjCard({ d }) {
  const [pos, setPos] = useState(0);
  return (
    <article className="dj">
      <img src={`/api/dj/${d.id}/photo/${pos}`} alt={d.name} loading="lazy" />
      <div className="thumbs">
        {[0, 1, 2].map((i) => (
          <button key={i} type="button" aria-label={`${d.name} ${i + 1}`} aria-pressed={pos === i} onClick={() => setPos(i)}>
            <img src={`/api/dj/${d.id}/photo/${i}`} alt="" loading="lazy" />
          </button>
        ))}
      </div>
      <h3>{d.name}</h3>
      {d.styles && <p className="tags">{d.styles}</p>}
      {d.instagram && <Instagram handle={d.instagram} name={d.name} />}
      <p>{d.bio}</p>
    </article>
  );
}

export default function Home() {
  const { t } = useT();
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > window.innerHeight * 0.6);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  return (
    <>
      <Header />
      <Sound />
      <section className="hero">
        <div className="wrap hero-body">
          <img className="emblem" src="/img/isotipo.png" alt="" width="422" height="305" />
          <p className="brand-name">{BRAND}</p>
          <h1>{t.hero.title}</h1>
          <p className="tagline">{t.hero.tagline}</p>
          <Wave />
          <p className="lead">{t.hero.lead}</p>
          <div className="hero-actions">
            <button type="button" className="btn" onClick={join}>{t.hero.cta}</button>
            <a className="btn ghost" href="#fechas">{t.hero.dates}</a>
            <a className="btn ghost" href="#evento">{t.hero.plan}</a>
          </div>
        </div>
        <ul className="wrap facts">
          {t.hero.facts.map(([icon, title, text]) => (
            <li key={icon}><Icon name={icon} /><div><strong>{title}</strong><span>{text}</span></div></li>
          ))}
        </ul>
      </section>
      <section className="wrap pitch">
        <h2>{t.pitch.title}</h2>
        <p>{t.pitch.text}</p>
      </section>
      <div className="wrap pair">
        <img src="/img/sunset.jpg" alt="" loading="lazy" />
        <img src="/img/finca.jpg" alt="" loading="lazy" />
      </div>
      <Djs />
      <section className="wrap">
        <h2>{t.gear.title}</h2>
        <p className="sec-lead">{t.gear.lead}</p>
        <Cards items={t.gear.items} className="steps four" />
      </section>
      <section className="wrap">
        <h2>{t.pay.title}</h2>
        <Cards items={t.pay.items} className="steps two-col" />
      </section>
      <Gigs />
      <BookEvent />
      <section className="wrap">
        <h2>{t.how.title}</h2>
        <Cards items={t.how.items} />
        <p className="center-text"><button type="button" className="btn" onClick={join}>{t.hero.cta}</button></p>
      </section>
      <Footer />
      {scrolled && <div className="sticky"><button type="button" className="btn" onClick={join}>{t.hero.cta}</button></div>}
    </>
  );
}
