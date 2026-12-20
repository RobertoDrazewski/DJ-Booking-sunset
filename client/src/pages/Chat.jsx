import { useEffect, useState } from 'react';
import { api } from '../api.js';
import ChatBox from '../components/ChatBox.jsx';

export default function Chat() {
  const token = window.location.pathname.split('/')[2] || '';
  const [name, setName] = useState(null);
  const [missing, setMissing] = useState(false);
  useEffect(() => { api(`/chat/${token}`).then((r) => setName(r.name)).catch(() => setMissing(true)); }, [token]);
  return (
    <main className="wrap narrow center chat-page">
      <img className="emblem" src="/img/isotipo.png" alt="" width="120" />
      <h1 className="small">Sunset Sessions Mza</h1>
      {missing ? <p>Este enlace no es válido. Revisá el correo que te enviamos.</p> : name && (
        <>
          <p className="hint">Hola {name}. Acá conversás con nuestro equipo: te avisamos por correo cuando haya un mensaje nuevo.</p>
          <ChatBox base={`/chat/${token}`} mine={false} empty="Todavía no hay mensajes. Escribinos cuando quieras." />
        </>
      )}
    </main>
  );
}
