import { useState } from 'react';
import Icon from './Icon.jsx';

const iso = (y, m, d) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

/** Calendario mensual, semana desde el lunes. `day(fecha)` devuelve { disabled, className, title, mark }. */
export default function Calendar({ lang, value, onPick, day, start }) {
  const [cursor, setCursor] = useState(() => new Date(`${value || start}T12:00`));
  const y = cursor.getFullYear();
  const m = cursor.getMonth();
  const fmt = (o, d) => new Intl.DateTimeFormat(lang, o).format(d);
  const offset = (new Date(y, m, 1).getDay() + 6) % 7;
  return (
    <div className="cal">
      <div className="cal-head">
        <button type="button" aria-label="‹" onClick={() => setCursor(new Date(y, m - 1, 1))}><Icon name="left" /></button>
        <span>{fmt({ month: 'long', year: 'numeric' }, cursor)}</span>
        <button type="button" aria-label="›" onClick={() => setCursor(new Date(y, m + 1, 1))}><Icon name="right" /></button>
      </div>
      <div className="cal-grid">
        {Array.from({ length: 7 }, (_, i) => <span key={i} className="wd">{fmt({ weekday: 'narrow' }, new Date(2024, 0, 1 + i))}</span>)}
        {Array.from({ length: offset }, (_, i) => <span key={`o${i}`} />)}
        {Array.from({ length: new Date(y, m + 1, 0).getDate() }, (_, i) => {
          const date = iso(y, m, i + 1);
          const s = day(date);
          return (
            <button key={date} type="button" disabled={s.disabled} title={s.title} className={s.className} aria-pressed={date === value} onClick={() => onPick(date)}>
              {i + 1}{s.mark && <i />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
