import { useEffect, useState } from 'react';
import { loadAll, shift, warnings } from '../../db/insights';
import { faDate, todayLocal } from '../../db/dates';
import Day from '../../ui/Day';
const part = (d: string, o: Intl.DateTimeFormatOptions, l = 'fa-IR') => new Intl.DateTimeFormat(`${l}-u-ca-persian`, { ...o, timeZone: 'UTC' }).format(new Date(d));
const num = (d: string) => parseInt(part(d, { day: 'numeric' }, 'en'), 10);
export default function Calendar() {
  const [sel, setSel] = useState(todayLocal()), [data, setData] = useState<Awaited<ReturnType<typeof loadAll>>>({ sessions: [], logs: [] });
  useEffect(() => { loadAll().then(setData); }, []);
  const first = shift(sel, 1 - num(sel));
  const days: string[] = [];
  for (let d = first; !days.length || num(d) !== 1; d = shift(d, 1)) days.push(d);
  const next = shift(first, days.length);
  return <section><h1>تقویم</h1><div className="form">
    <div className="row"><button className="ghost" onClick={() => setSel(shift(first, -1))}>ماه قبل</button><b>{part(first, { month: 'long', year: 'numeric' })}</b><button className="ghost" onClick={() => setSel(next)}>ماه بعد</button></div>
    <div className="grid">
      {['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'].map(w => <small key={w}>{w}</small>)}
      {Array.from({ length: (new Date(first).getUTCDay() + 1) % 7 }, (_, i) => <span key={i} />)}
      {days.map(d => {
        const s = data.sessions.filter(x => x.localDate === d);
        return <button key={d} data-date={d} aria-pressed={d === sel} onClick={() => setSel(d)}>{num(d).toLocaleString('fa')}
          <i>{s.map(x => ({ gym: 'ب', football: 'ف', match: 'م' })[x.kind]).join('')}{warnings(d, data.sessions, data.logs).length ? '!' : ''}</i></button>;
      })}
    </div>
    <small>ب: بدنسازی، ف: فوتبال، م: مسابقه، !: هشدار</small>
    <b>{faDate(sel)}</b>
    <Day day={sel} sessions={data.sessions} logs={data.logs} />
  </div></section>;
}
