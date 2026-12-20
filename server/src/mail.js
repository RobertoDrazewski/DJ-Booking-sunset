import nodemailer from 'nodemailer';
import { env } from './config.js';

export const mailEnabled = Boolean(env.smtpUser && env.smtpPass);
const transport = mailEnabled
  ? nodemailer.createTransport({ host: env.smtpHost, port: 465, secure: true, auth: { user: env.smtpUser, pass: env.smtpPass } })
  : null;

/** Envía un correo; nunca hace fallar a quien lo llama y nunca deja la clave en un log. */
export async function sendMail({ to, subject, text }) {
  if (!transport || !to) return false;
  try {
    await transport.sendMail({ from: `"Sunset Sessions Mza" <${env.smtpUser}>`, to, subject, text });
    return true;
  } catch (e) {
    console.error('mail', e.code || 'error');
    return false;
  }
}
