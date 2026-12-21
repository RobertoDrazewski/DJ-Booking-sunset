import { useEffect } from 'react';
import { INFO, INFO_LINKS } from '@shared/i18n/info.js';
import Footer from '../components/Footer.jsx';
import Header from '../components/Header.jsx';
import Icon from '../components/Icon.jsx';
import { useT } from '../i18n/index.jsx';

function Faq({ title, items }) {
  return (
    <div className="faq-col">
      <h3>{title}</h3>
      {items.map((f) => (
        <details key={f.q} className="faq">
          <summary>{f.q}</summary>
          <p>{f.a}</p>
        </details>
      ))}
    </div>
  );
}

export default function Info() {
  const { code } = useT();
  const d = INFO[code] || INFO.es;
  useEffect(() => {
    if (!window.location.hash) return;
    const el = document.getElementById(window.location.hash.slice(1));
    if (el) el.scrollIntoView();
  }, []);
  return (
    <>
      <Header />
      <main className="wrap info">
        <header className="info-head">
          <h1>{d.title}</h1>
          <p className="sec-lead">{d.sub}</p>
          <nav className="info-nav" aria-label={d.title}>
            {INFO_LINKS.map((id) => <a key={id} href={`#${id}`}>{d.links[id]}</a>)}
          </nav>
        </header>
        {d.sections.map((s) => (
          <section key={s.id} id={s.id} className="info-sec">
            <h2>{s.title}</h2>
            <div className="steps two-col">
              {s.items.map((it) => (
                <article key={it.t} className="card"><Icon name={it.i} /><div><h3>{it.t}</h3><p>{it.d}</p></div></article>
              ))}
            </div>
          </section>
        ))}
        <section id="faq" className="info-sec">
          <h2>{d.faqTitle}</h2>
          <div className="faq-grid">
            <Faq title={d.faqEmpresasTitle} items={d.faqEmpresas} />
            <Faq title={d.faqDjsTitle} items={d.faqDjs} />
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
