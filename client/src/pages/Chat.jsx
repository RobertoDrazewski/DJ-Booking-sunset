import { useEffect, useState } from 'react';
import { api } from '../api.js';
import ChatBox from '../components/ChatBox.jsx';

/** Puntuación del DJ por parte de quien contrató, una vez realizado el evento. */
function Rate({ token, rating }) {
  const [score, setScore] = useState(rating.score || 0);
  const [comment, setComment] = useState(rating.comment || '');
  const [state, setState] = useState(rating.score ? 'saved' : 'idle');
  const send = async (e) => {
    e.preventDefault();
    if (!score) return;
    setState('sending');
    try { await api(`/chat/${token}/rating`, 'POST', { score, comment }); setState('saved'); } catch { setState('error'); }
  };
  return (
    <form className="panel rate" onSubmit={send}>
      <h3>Puntúe el servicio de {rating.dj}</h3>
      <p className="hint">Su opinión ayuda a mantener la calidad de nuestra cartera.</p>
      <div className="stars" role="radiogroup" aria-label="Puntuación">
        {[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" role="radio" aria-checked={score === n} aria-label={`${n}`} className={n <= score ? 'on' : ''} onClick={() => { setScore(n); setState('idle'); }}>★</button>)}
      </div>
      <label>Comentario (opcional)<textarea rows="2" maxLength="400" value={comment} onChange={(e) => { setComment(e.target.value); setState('idle'); }} /></label>
      {state === 'saved' ? <p className="ok" role="status">Puntuación registrada. Gracias.</p> : <button type="submit" className="btn small" disabled={!score || state === 'sending'}>Enviar puntuación</button>}
      {state === 'error' && <p className="error" role="alert" data-bad>No pudimos registrar la puntuación. Pruebe de nuevo.</p>}
    </form>
  );
}

export default function Chat() {
  const token = window.location.pathname.split('/')[2] || '';
  const [name, setName] = useState(null);
  const [missing, setMissing] = useState(false);
  const [rating, setRating] = useState(null);
  useEffect(() => { api(`/chat/${token}`).then((r) => { setName(r.name); setRating(r.rating); }).catch(() => setMissing(true)); }, [token]);
  return (
    <main className="wrap narrow center chat-page">
      <img className="emblem" src="/img/isotipo.png" alt="" width="120" />
      <h1 className="small">Sunset Sessions Mza</h1>
      {missing ? <p>Este enlace no es válido. Revisá el correo que te enviamos.</p> : name && (
        <>
          <p className="hint">Hola {name}. Acá conversás con nuestro equipo: te avisamos por correo cuando haya un mensaje nuevo.</p>
          {rating && <Rate token={token} rating={rating} />}
          <ChatBox base={`/chat/${token}`} mine={false} empty="Todavía no hay mensajes. Escribinos cuando quieras." />
        </>
      )}
    </main>
  );
}
