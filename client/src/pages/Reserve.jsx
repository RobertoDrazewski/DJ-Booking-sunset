import WhatsApp from '../components/WhatsApp.jsx';
import { useEffect, useState } from 'react';
import { AMBIENCES, EVENT_TYPES, NEEDS, POWER, SETTINGS, STYLES, TRI, VENUES, longDate, todayISO } from '@shared/constants.js';
import { go } from '../App.jsx';
import { api } from '../api.js';
import Calendar from '../components/Calendar.jsx';
import Captcha from '../components/Captcha.jsx';
import Header from '../components/Header.jsx';
import { useT } from '../i18n/index.jsx';

const EMPTY = {
  eventType: '', styles: [], ambience: '', date: '', start: '18:00', end: '23:00', venue: '', address: '', size: '',
  setting: '', permit: '', power: '', kw: '', access: '', accessNote: '', guests: '', needs: [], notes: '', name: '', email: '', phone: '',
};

const READY = [
  (f) => f.eventType,
  (f) => f.styles.length && f.ambience,
  (f) => f.date && f.start && f.end,
  (f) => f.venue && f.address.trim().length >= 3 && f.setting && f.permit && f.power && f.access,
  (f) => Number(f.guests) >= 1 && Number(f.guests) <= 10000,
  (f) => f.needs.length,
  (f) => f.name.trim().length >= 2 && /^\S+@\S+\.\S+$/.test(f.email) && f.phone.trim().length >= 6,
];

function Chips({ group, values, value, onChange, multi }) {
  const { t } = useT();
  const on = (v) => (multi ? value.includes(v) : value === v);
  const pick = (v) => onChange(multi ? (on(v) ? value.filter((x) => x !== v) : [...value, v]) : v);
  return <div className="chips">{values.map((v) => <button key={v} type="button" aria-pressed={on(v)} onClick={() => pick(v)}>{t.opt[group][v]}</button>)}</div>;
}

export default function Reserve() {
  const { t, lang } = useT();
  const w = t.wizard;
  const [step, setStep] = useState(0);
  const [f, setF] = useState(EMPTY);
  const [blocked, setBlocked] = useState([]);
  const [siteKey, setSiteKey] = useState(null);
  const [captcha, setCaptcha] = useState('');
  const [round, setRound] = useState(0);
  const [state, setState] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    api('/blocked').then(setBlocked).catch(() => {});
    api('/config').then((c) => setSiteKey(c.turnstileSiteKey)).catch(() => setSiteKey(''));
  }, []);
  const set = (key) => (v) => { setError(''); setF((x) => ({ ...x, [key]: v?.target ? v.target.value : v })); };
  const today = todayISO();
  const input = (key, label, props) => <label>{label}<input value={f[key]} onChange={set(key)} {...props} /></label>;

  async function submit() {
    if (siteKey && !captcha) return setError(w.captcha);
    setState('sending');
    try {
      await api('/requests', 'POST', { ...f, lang, captcha });
      setState('done');
      window.scrollTo(0, 0);
    } catch (e) {
      setState('');
      setCaptcha('');
      setRound((n) => n + 1);
      if (e.message === 'busy') { setBlocked((b) => [...b, f.date]); setF((x) => ({ ...x, date: '' })); setStep(2); setError(w.busy); } else setError(w.error);
    }
  }

  function next(e) {
    e.preventDefault();
    if (!READY[step](f)) return setError(w.missing);
    setError('');
    if (step === READY.length - 1) return submit();
    setStep(step + 1);
    window.scrollTo(0, 0);
  }

  if (state === 'done') {
    return (<><Header /><main className="wrap narrow center"><h1>{w.doneTitle}</h1><p>{w.doneText}</p><p><WhatsApp /></p><button type="button" className="btn" onClick={() => go('/')}>{w.home}</button></main></>);
  }

  return (
    <>
      <Header />
      <main className="wrap narrow">
        <div className="progress"><i style={{ width: `${((step + 1) / READY.length) * 100}%` }} /></div>
        <h1 className="small">{w.titles[step]}</h1>
        <form onSubmit={next} noValidate>
          {step === 0 && <Chips group="event" values={EVENT_TYPES} value={f.eventType} onChange={set('eventType')} />}
          {step === 1 && (<>
            <p>{w.styles}</p><Chips group="style" values={STYLES} value={f.styles} onChange={set('styles')} multi />
            <p>{w.ambience}</p><Chips group="ambience" values={AMBIENCES} value={f.ambience} onChange={set('ambience')} />
          </>)}
          {step === 2 && (<>
            <Calendar lang={lang} value={f.date} start={today} onPick={set('date')} day={(d) => ({ disabled: d < today || blocked.includes(d), className: blocked.includes(d) ? 'full' : '', title: blocked.includes(d) ? w.busy : undefined })} />
            {f.date && <p className="accent">{longDate(f.date, lang)}</p>}
            <div className="two">{input('start', w.start, { type: 'time' })}{input('end', w.end, { type: 'time' })}</div>
            {f.end < f.start && <p className="hint">{w.overnight}</p>}
          </>)}
          {step === 3 && (<>
            <p>{w.venue}</p><Chips group="venue" values={VENUES} value={f.venue} onChange={set('venue')} />
            {input('address', w.address, { maxLength: 200 })}
            {input('size', w.size, { inputMode: 'numeric', maxLength: 20 })}
            <p>{w.setting}</p><Chips group="setting" values={SETTINGS} value={f.setting} onChange={set('setting')} />
            <p>{w.permit}</p><Chips group="tri" values={TRI} value={f.permit} onChange={set('permit')} />
            <p>{w.power}</p><Chips group="power" values={POWER} value={f.power} onChange={set('power')} />
            {input('kw', w.kw, { inputMode: 'decimal', maxLength: 20 })}
            <p>{w.access}</p><Chips group="tri" values={TRI} value={f.access} onChange={set('access')} />
            {input('accessNote', w.accessNote, { maxLength: 300 })}
          </>)}
          {step === 4 && input('guests', w.guests, { type: 'number', min: 1, max: 10000, inputMode: 'numeric' })}
          {step === 5 && (<>
            <Chips group="need" values={NEEDS} value={f.needs} multi onChange={(v) => {
              // «DJ con sonido» y «Solo DJ» se excluyen entre sí.
              const added = v.find((x) => !f.needs.includes(x));
              const drop = { dj_sound: 'dj_only', dj_only: 'dj_sound' }[added];
              set('needs')(v.filter((x) => x !== drop));
            }} />
            <label>{w.notes}<textarea rows="4" maxLength="1500" value={f.notes} onChange={set('notes')} /></label>
          </>)}
          {step === 6 && (<>
            {input('name', w.name, { autoComplete: 'name', maxLength: 100 })}
            {input('email', w.email, { type: 'email', autoComplete: 'email', maxLength: 120 })}
            {input('phone', w.phone, { type: 'tel', autoComplete: 'tel', maxLength: 40 })}
            <p className="hint">{w.noPay}</p>
            {siteKey && <Captcha key={round} siteKey={siteKey} onToken={setCaptcha} />}
          </>)}
          {error && <p className="error" role="alert">{error}</p>}
          <div className="actions">
            <button type="button" className="btn ghost" onClick={() => (step ? (setError(''), setStep(step - 1)) : go('/'))}>{w.back}</button>
            <button type="submit" className="btn" disabled={state === 'sending'}>{step === READY.length - 1 ? (state === 'sending' ? w.sending : w.send) : w.next}</button>
          </div>
        </form>
      </main>
    </>
  );
}
