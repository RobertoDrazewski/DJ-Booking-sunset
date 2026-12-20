import { useCallback, useEffect, useRef, useState } from 'react';
import { Send } from 'lucide-react';
import { api } from '../api.js';

const hour = (s) => new Intl.DateTimeFormat('es-AR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Argentina/Mendoza' }).format(new Date(`${s.replace(' ', 'T')}Z`));

/** Conversación de a dos. `base` es la ruta del API; `mine` dice qué mensajes son propios (admin: fromAdmin = 1). */
export default function ChatBox({ base, mine, empty, onError }) {
  const [msgs, setMsgs] = useState(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const end = useRef(null);
  const load = useCallback(() => api(base).then((r) => setMsgs(r.messages)).catch((e) => onError?.(e)), [base, onError]);
  useEffect(() => { load(); const t = setInterval(load, 15000); return () => clearInterval(t); }, [load]);
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }); }, [msgs?.length]);
  const send = async (e) => {
    e.preventDefault();
    if (!text.trim() || busy) return;
    setBusy(true);
    try { await api(base, 'POST', { body: text }); setText(''); await load(); } catch (err) { onError?.(err); } finally { setBusy(false); }
  };
  return (
    <div className="chat">
      <div className="chat-log" role="log" aria-live="polite">
        {msgs && !msgs.length && <p className="hint">{empty}</p>}
        {msgs?.map((m) => <p key={m.id} className={`chat-msg ${Boolean(m.fromAdmin) === mine ? 'mine' : 'theirs'}`}>{m.body}<small>{hour(m.at)}</small></p>)}
        <span ref={end} />
      </div>
      <form className="chat-form" onSubmit={send}>
        <input value={text} maxLength="1500" onChange={(e) => setText(e.target.value)} placeholder="Escribí tu mensaje" aria-label="Mensaje" />
        <button type="submit" className="btn small" disabled={busy || !text.trim()} aria-label="Enviar"><Send size={18} /></button>
      </form>
    </div>
  );
}
