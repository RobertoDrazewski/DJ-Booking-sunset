import { useCallback, useEffect, useMemo, useState } from 'react';
import { isBlockedDate, longDate, todayISO } from '@shared/constants.js';
import { api, useConfig } from '../api.js';
import Calendar from '../components/Calendar.jsx';
import Captcha from '../components/Captcha.jsx';
import Icon from '../components/Icon.jsx';
import { useT } from '../i18n/index.jsx';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const blank = { company: '', contact: '', email: '', phone: '', venue: 'otro', place: '', guests: '', start: '20:00', end: '01:00', note: '', website: '' };

/** Pedido de DJ para un evento: cualquier empresa o cliente elige fecha, lugar e invitados. */
export default function BookEvent() {
  const { t, lang } = useT();
  const b = t.book;
  const config = useConfig();
  const [avail, setAvail] = useState(null);
  const [date, setDate] = useState('');
  const [f, setF] = useState(blank);
  const [token, setToken] = useState('');
  const [errors, setErrors] = useState({});
  const [state, setState] = useState('idle'); // idle | sending | ok
  const onToken = useCallback((v) => setToken(v), []);
  const load = useCallback(() => api('/booking/availability').then(setAvail).catch(() => setAvail({ capacity: 1, days: {}, terranea: [] })), []);
  useEffect(() => { load(); }, [load]);
  const today = todayISO();
  const taken = useMemo(() => (date) => isBlockedDate(date) || (avail?.days[date] || 0) >= (avail?.capacity || 1), [avail]);
  if (!avail) return null;
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const bad = (k) => errors[k] && <span className="error" role="alert">{errors[k]}</span>;
  const terraneaTaken = date && avail.terranea.includes(date);

  function validate() {
    const x = {};
    const E = b.errors;
    if (f.company.trim().length < 2) x.company = E.company;
    if (f.contact.trim().length < 2) x.contact = E.contact;
    if (!EMAIL.test(f.email.trim())) x.email = E.email;
    if (f.phone.trim().length < 6) x.phone = E.phone;
    if (!date) x.date = E.date;
    if (f.venue === 'otro' && f.place.trim().length < 3) x.place = E.place;
    if (!(Number(f.guests) >= 1)) x.guests = E.guests;
    if (f.start === f.end) x.end = E.time;
    if (config?.turnstileSiteKey && !token) x.captcha = b.captcha;
    return x;
  }

  async function send(e) {
    e.preventDefault();
    const x = validate();
    setErrors(x);
    if (Object.keys(x).length) return document.querySelector('.book-form [data-bad]')?.scrollIntoView({ block: 'center' });
    setState('sending');
    try {
      await api('/booking', 'POST', { ...f, company: f.company.trim(), contact: f.contact.trim(), email: f.email.trim(), phone: f.phone.trim(), place: f.place.trim(), guests: Number(f.guests), date, captcha: token || undefined });
      setState('ok');
    } catch (err) {
      setState('idle');
      if (err.status === 409) { load(); setDate(''); setErrors({ form: err.message === 'duplicate' ? b.duplicate : b.full }); }
      else setErrors({ form: err.message === 'captcha' ? b.captcha : b.server });
    }
  }

  if (state === 'ok') return <section id="evento" className="wrap narrow-sec"><h2>{b.title}</h2><p className="ok" role="status"><Icon name="check" />{b.ok}</p></section>;
  return (
    <section id="evento" className="wrap narrow-sec">
      <h2>{b.title}</h2>
      <p className="sec-lead">{b.lead}</p>
      <p className="hint center-text">{b.rights}</p>
      <form className="book-form" onSubmit={send} noValidate lang={lang}>
        <Calendar lang={lang} start={today} value={date} onPick={(d) => { setDate(d); setErrors((s) => ({ ...s, date: '' })); }}
          day={(d) => { const full = d < today || taken(d); return { disabled: full, className: full ? '' : 'abierta', mark: !full, title: full ? b.legend[1] : b.legend[0] }; }} />
        <p className="legend"><span className="dot open" />{b.legend[0]} <span className="dot" />{b.legend[1]}</p>
        {date ? <p className="tags center-text">{longDate(date, lang)}</p> : <p className="hint center-text" {...(errors.date ? { 'data-bad': true } : {})}>{errors.date || b.pick}</p>}
        <label>{b.company}<input maxLength={100} autoComplete="organization" value={f.company} onChange={set('company')} />{bad('company')}</label>
        <label>{b.contact}<input maxLength={80} autoComplete="name" value={f.contact} onChange={set('contact')} />{bad('contact')}</label>
        <label>{b.email}<input type="email" inputMode="email" autoComplete="email" value={f.email} onChange={set('email')} />{bad('email')}</label>
        <label>{b.phone}<input type="tel" inputMode="tel" autoComplete="tel" value={f.phone} onChange={set('phone')} />{bad('phone')}</label>
        <fieldset className="chips" aria-label={b.venue}>
          <legend>{b.venue}</legend>
          <button type="button" aria-pressed={f.venue === 'terranea'} disabled={terraneaTaken} onClick={() => setF((s) => ({ ...s, venue: 'terranea' }))}>{b.venueTerranea}</button>
          <button type="button" aria-pressed={f.venue === 'otro'} onClick={() => setF((s) => ({ ...s, venue: 'otro' }))}>{b.venueOther}</button>
        </fieldset>
        {f.venue === 'otro' && <label>{b.place}<input maxLength={160} value={f.place} onChange={set('place')} />{bad('place')}</label>}
        <label>{b.guests}<input type="number" inputMode="numeric" min="1" max="5000" value={f.guests} onChange={set('guests')} />{bad('guests')}</label>
        <div className="two">
          <label>{b.start}<input type="time" value={f.start} onChange={set('start')} /></label>
          <label>{b.end}<input type="time" value={f.end} onChange={set('end')} />{bad('end')}</label>
        </div>
        <label>{b.note}<textarea rows="3" maxLength={600} value={f.note} onChange={set('note')} /></label>
        <input className="trap" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.website} onChange={set('website')} />
        {config?.turnstileSiteKey && <><Captcha siteKey={config.turnstileSiteKey} onToken={onToken} />{bad('captcha')}</>}
        {errors.form && <p className="error" role="alert" data-bad>{errors.form}</p>}
        <div className="actions"><button type="submit" className="btn" disabled={state === 'sending'}>{state === 'sending' ? b.sending : b.send}</button></div>
      </form>
    </section>
  );
}
