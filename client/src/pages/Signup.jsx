import { useCallback, useState } from 'react';
import { MIN_POWER_W, igHandle } from '@shared/constants.js';
import { go } from '../App.jsx';
import { track } from '../metrics.js';
import { api, shrink, store, useConfig } from '../api.js';
import Captcha from '../components/Captcha.jsx';
import Footer from '../components/Footer.jsx';
import Header from '../components/Header.jsx';
import Icon from '../components/Icon.jsx';
import { useT } from '../i18n/index.jsx';

const blank = { name: '', email: '', phone: '', instagram: '', styles: '', bio: '', powerW: '', speakers: '', mixer: '', ownBooth: null, equipmentNotes: '', commit: false, consent: false, website: '' };
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function Done({ code }) {
  const { t } = useT();
  const [copied, setCopied] = useState(false);
  const copy = () => navigator.clipboard?.writeText(code).then(() => setCopied(true)).catch(() => {});
  return (
    <main className="wrap narrow center-block">
      <h1 className="small">{t.signup.doneTitle}</h1>
      <p>{t.signup.doneText}</p>
      <p className="hint">{t.signup.codeLabel}</p>
      <p className="code" aria-live="polite">{code}</p>
      <button type="button" className="btn ghost" onClick={copy}>{copied ? t.signup.copied : t.signup.copy}</button>
      <p><button type="button" className="btn" onClick={() => { go('/'); setTimeout(() => document.getElementById('fechas')?.scrollIntoView(), 50); }}>{t.signup.seeDates}</button></p>
      <p><a href="/" onClick={(e) => { e.preventDefault(); go('/'); }}>{t.signup.home}</a></p>
    </main>
  );
}

export default function Signup() {
  const { t } = useT();
  const config = useConfig();
  const [f, setF] = useState(blank);
  const [photos, setPhotos] = useState([null, null, null]);
  const [token, setToken] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState('');
  const onToken = useCallback((v) => setToken(v), []);
  const E = t.signup.errors;
  const set = (key) => (e) => setF((s) => ({ ...s, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  async function pick(i, file) {
    if (!file) return;
    try {
      const url = await shrink(file);
      setPhotos((p) => p.map((x, j) => (j === i ? url : x)));
      setErrors((x) => ({ ...x, photos: undefined }));
    } catch { setErrors((x) => ({ ...x, photos: E.photo })); }
  }

  function validate() {
    const x = {};
    if (f.name.trim().length < 2) x.name = E.name;
    if (!EMAIL.test(f.email.trim())) x.email = E.email;
    if (f.phone.trim().length < 6) x.phone = E.phone;
    if (igHandle(f.instagram) === null) x.instagram = E.instagram;
    if (f.bio.trim().length < 30) x.bio = E.bio;
    if (!(Number(f.powerW) >= MIN_POWER_W)) x.power = E.power;
    if (f.speakers.trim().length < 3) x.speakers = E.speakers;
    if (f.mixer.trim().length < 3) x.mixer = E.mixer;
    if (f.ownBooth === null) x.booth = E.booth;
    if (photos.includes(null)) x.photos = E.photos;
    if (!f.commit) x.commit = E.commit;
    if (!f.consent) x.consent = E.consent;
    if (config?.turnstileSiteKey && !token) x.captcha = E.captcha;
    return x;
  }

  async function submit(e) {
    e.preventDefault();
    const x = validate();
    setErrors(x);
    if (Object.keys(x).length) { document.querySelector('[data-bad]')?.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
    setBusy(true);
    try {
      const body = { ...f, powerW: Number(f.powerW), ownBooth: f.ownBooth, photos, captcha: token || undefined };
      delete body.consent;
      const r = await api('/djs', 'POST', body);
      track('signup');
      store.write({ email: f.email.trim().toLowerCase(), code: r.code });
      setCode(r.code);
      window.scrollTo(0, 0);
    } catch (err) {
      const key = err.status === 409 ? 'exists' : err.status === 503 ? 'full' : err.message === 'captcha' ? 'captcha' : err.fields?.photos ? 'photo' : 'server';
      setErrors({ form: E[key] });
      setBusy(false);
    }
  }

  if (code) return <><Header /><Done code={code} /></>;
  const bad = (k) => (errors[k] ? { 'data-bad': true, 'aria-invalid': true } : {});
  const msg = (k) => errors[k] && <span className="error" role="alert">{errors[k]}</span>;
  return (
    <>
      <Header />
      <main className="wrap narrow">
        <button type="button" className="link" onClick={() => go('/')}>{t.signup.back}</button>
        <h1 className="small">{t.signup.title}</h1>
        <p className="hint">{t.signup.lead}</p>
        <form onSubmit={submit} noValidate>
          <h2 className="form-h">{t.signup.about}</h2>
          <label>{t.signup.name}<input maxLength={60} autoComplete="nickname" value={f.name} onChange={set('name')} {...bad('name')} />{msg('name')}</label>
          <label>{t.signup.email}<input type="email" inputMode="email" autoComplete="email" maxLength={120} value={f.email} onChange={set('email')} {...bad('email')} />{msg('email')}</label>
          <label>{t.signup.phone}<input type="tel" inputMode="tel" autoComplete="tel" maxLength={40} value={f.phone} onChange={set('phone')} {...bad('phone')} />{msg('phone')}</label>
          <label>{t.signup.instagram}<input autoCapitalize="none" maxLength={200} value={f.instagram} onChange={set('instagram')} {...bad('instagram')} />{msg('instagram')}</label>
          <label>{t.signup.styles}<input maxLength={120} value={f.styles} onChange={set('styles')} /></label>
          <label>{t.signup.bio}<textarea rows="5" maxLength={800} value={f.bio} onChange={set('bio')} {...bad('bio')} /><span className="hint">{t.signup.bioHint}</span>{msg('bio')}</label>

          <h2 className="form-h">{t.signup.gear}</h2>
          <p className="hint">{t.signup.gearLead}</p>
          <label>{t.signup.power}<input type="number" inputMode="numeric" min="0" max="200000" value={f.powerW} onChange={set('powerW')} {...bad('power')} /><span className="hint">{t.signup.powerHint}</span>{msg('power')}</label>
          <label>{t.signup.speakers}<input maxLength={200} value={f.speakers} onChange={set('speakers')} {...bad('speakers')} /><span className="hint">{t.signup.speakersHint}</span>{msg('speakers')}</label>
          <label>{t.signup.mixer}<input maxLength={200} value={f.mixer} onChange={set('mixer')} {...bad('mixer')} /><span className="hint">{t.signup.mixerHint}</span>{msg('mixer')}</label>
          <fieldset {...bad('booth')}>
            <legend>{t.signup.booth}</legend>
            <div className="chips">
              {[[true, t.signup.yes], [false, t.signup.no]].map(([v, label]) => (
                <button key={label} type="button" aria-pressed={f.ownBooth === v} onClick={() => setF((s) => ({ ...s, ownBooth: v }))}>{label}</button>
              ))}
            </div>
            {msg('booth')}
          </fieldset>
          <label>{t.signup.notes}<textarea rows="3" maxLength={600} value={f.equipmentNotes} onChange={set('equipmentNotes')} /></label>

          <h2 className="form-h">{t.signup.photos}</h2>
          <p className="hint">{t.signup.photosLead}</p>
          <div className="slots" {...bad('photos')}>
            {photos.map((p, i) => (
              <label key={i} className="slot">
                {p ? <img src={p} alt="" /> : <Icon name="download" />}
                <span>{t.signup.slots[i]}</span>
                <input type="file" accept="image/*" onChange={(e) => pick(i, e.target.files[0])} />
              </label>
            ))}
          </div>
          {msg('photos')}

          <label className="check" {...bad('commit')}><input type="checkbox" checked={f.commit} onChange={set('commit')} /><span>{t.signup.commit}</span></label>
          {msg('commit')}
          <label className="check" {...bad('consent')}><input type="checkbox" checked={f.consent} onChange={set('consent')} /><span>{t.signup.consent}</span></label>
          {msg('consent')}
          <input className="trap" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.website} onChange={set('website')} />
          {config?.turnstileSiteKey && <><Captcha siteKey={config.turnstileSiteKey} onToken={onToken} />{msg('captcha')}</>}
          {errors.form && <p className="error" role="alert" data-bad>{errors.form}</p>}
          <div className="actions"><button type="submit" className="btn" disabled={busy}>{busy ? t.signup.sending : t.signup.send}</button></div>
        </form>
      </main>
      <Footer />
    </>
  );
}
