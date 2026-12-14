import nodemailer from 'nodemailer';
import { BRAND, longDate, money } from '../../shared/constants.js';
import { DICTS } from '../../shared/i18n/index.js';
import { env } from './config.js';

let transport;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

async function send({ to, subject, replyTo, lines, rows = [], link }) {
  const text = [...lines, ...rows.map(([k, v]) => `${k}: ${v}`), link && `${link.label}: ${link.url}`].filter(Boolean).join('\n');
  if (!env.smtpPass) {
    if (env.prod) throw new Error('mail_not_configured');
    console.log(`[correo simulado] a ${to}: ${subject}\n${text}`);
    return;
  }
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#221c19;max-width:560px;margin:0 auto">
<div style="background:#0c0a09;color:#d8d9de;padding:22px;text-align:center;font-weight:300;font-size:19px;letter-spacing:5px">${esc(BRAND.toUpperCase())}</div>
${lines.map((l) => `<p>${esc(l)}</p>`).join('')}
<table style="border-collapse:collapse">${rows.map(([k, v]) => `<tr><td style="padding:3px 14px 3px 0;color:#666;vertical-align:top">${esc(k)}</td><td style="padding:3px 0;white-space:pre-wrap">${esc(v)}</td></tr>`).join('')}</table>
${link ? `<p style="margin-top:22px"><a href="${esc(link.url)}" style="background:#8e4853;color:#f6eee2;padding:13px 26px;border-radius:2px;text-decoration:none">${esc(link.label)}</a></p>` : ''}
</div>`;
  transport ||= nodemailer.createTransport({ service: 'gmail', auth: { user: env.smtpUser, pass: env.smtpPass } });
  await transport.sendMail({ from: `"${BRAND}" <${env.smtpUser}>`, to, replyTo: replyTo || env.paulaEmail, subject, text, html });
}

/** Todas las respuestas del cliente, en el idioma pedido. */
export function detailRows(d, lang) {
  const { opt: o, wizard: w } = DICTS[lang];
  const list = (group, values) => values.map((v) => o[group][v]).join(', ');
  return [
    [w.steps[0], o.event[d.eventType]],
    [w.steps[1], `${list('style', d.styles)} · ${o.ambience[d.ambience]}`],
    [w.date, `${longDate(d.date, lang)} · ${d.start} – ${d.end}`],
    [w.venue, o.venue[d.venue]],
    [w.address, d.address],
    [w.size, d.size || '—'],
    [w.setting, o.setting[d.setting]],
    [w.permit, o.tri[d.permit]],
    [w.power, `${o.power[d.power]}${d.kw ? ` (${d.kw} kW)` : ''}`],
    [w.access, `${o.tri[d.access]}${d.accessNote ? ` · ${d.accessNote}` : ''}`],
    [w.guests, String(d.guests)],
    [w.steps[5], list('need', d.needs)],
    [w.notes, d.notes || '—'],
  ];
}

export const mailNewRequest = (id, d) => send({
  to: env.paulaEmail,
  replyTo: d.email,
  subject: `Nueva solicitud: ${DICTS.es.opt.event[d.eventType]} · ${d.date}`,
  lines: ['Entró un nuevo pedido de cotización.'],
  rows: [['Nombre', d.name], ['Correo', d.email], ['Teléfono', d.phone], ['Idioma', d.lang.toUpperCase()], ...detailRows(d, 'es')],
  link: { label: 'Abrir en el panel', url: `${env.siteUrl}/admin#${id}` },
});

export const mailReceived = (d) => {
  const m = DICTS[d.lang].mail.received;
  return send({ to: d.email, subject: `${m.subject} · ${BRAND}`, lines: [m.hello(d.name), m.body], rows: detailRows(d, d.lang) });
};

export const mailQuote = (d, quote) => {
  const t = DICTS[d.lang];
  const m = t.mail.quote;
  return send({
    to: d.email,
    subject: `${m.subject} · ${BRAND}`,
    lines: [t.mail.received.hello(d.name), m.body, m.note],
    rows: [
      [t.quote.event, t.opt.event[d.eventType]],
      [t.quote.date, `${longDate(d.date, d.lang)} · ${d.start} – ${d.end}`],
      ...(quote.includes ? [[t.quote.includes, quote.includes]] : []),
      [t.quote.total, money(quote.price, d.lang)],
    ],
    link: { label: m.cta, url: `${env.siteUrl}/cotizacion/${quote.token}` },
  });
};

export const mailAnswer = (id, d, accepted) => send({
  to: env.paulaEmail,
  replyTo: d.email,
  subject: `Cotización ${accepted ? 'aceptada' : 'rechazada'}: ${d.name} · ${d.date}`,
  lines: [`${d.name} ${accepted ? 'aceptó' : 'rechazó'} la cotización.`],
  link: { label: 'Abrir en el panel', url: `${env.siteUrl}/admin#${id}` },
});
