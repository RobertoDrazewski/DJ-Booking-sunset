import { useEffect, useState } from 'react';
import { longDate, money } from '@shared/constants.js';
import { api } from '../api.js';
import Header from '../components/Header.jsx';
import { useT } from '../i18n/index.jsx';

export default function Quote({ token }) {
  const { t, lang, setLang } = useT();
  const [q, setQ] = useState(null);
  const [busy, setBusy] = useState(false);
  const load = () => api(`/quote/${token}`).then((d) => { setQ(d); return d; }).catch(() => setQ({ missing: true }));
  useEffect(() => { load().then((d) => d?.lang && setLang(d.lang)); }, [token]);

  async function answer(accept) {
    if (!accept && !window.confirm(t.quote.confirmReject)) return;
    setBusy(true);
    await api(`/quote/${token}`, 'POST', { accept }).catch(() => {});
    await load();
    setBusy(false);
  }

  if (!q) return <Header />;
  if (q.missing) return (<><Header /><main className="wrap narrow center"><p>{t.quote.notFound}</p></main></>);
  const message = q.status === 'cotizada' ? null : { aceptada: t.quote.accepted, confirmada: t.quote.accepted, cancelada: t.quote.rejected }[q.status] || t.quote.closed;
  return (
    <>
      <Header />
      <main className="wrap narrow">
        <h1 className="small">{t.quote.title}</h1>
        <dl>
          <dt>{t.quote.event}</dt><dd>{t.opt.event[q.eventType]}</dd>
          <dt>{t.quote.date}</dt><dd>{longDate(q.date, lang)} · {q.start} – {q.end}</dd>
          {q.includes && (<><dt>{t.quote.includes}</dt><dd className="pre">{q.includes}</dd></>)}
          <dt>{t.quote.total}</dt><dd className="price">{money(q.price, lang)}</dd>
        </dl>
        {message ? <p className="accent">{message}</p> : (
          <div className="actions">
            <button type="button" className="btn ghost" disabled={busy} onClick={() => answer(false)}>{t.quote.reject}</button>
            <button type="button" className="btn" disabled={busy} onClick={() => answer(true)}>{t.quote.accept}</button>
          </div>
        )}
      </main>
    </>
  );
}
