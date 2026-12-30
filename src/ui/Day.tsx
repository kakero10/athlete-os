import { Link } from 'react-router-dom';
import { warnings, type Session } from '../db/insights';
import type { RecoveryLog } from '../db/types';
const kinds = { gym: 'بدنسازی', football: 'تمرین فوتبال', match: 'مسابقه' };
const states = { planned: 'برنامه‌ریزی‌شده', done: 'انجام‌شده', cancelled: 'لغوشده' };
export default function Day({ day, sessions, logs }: { day: string; sessions: Session[]; logs: RecoveryLog[] }) {
  const rows = sessions.filter(s => s.localDate === day).sort((a, b) => (a.startTime ?? '').localeCompare(b.startTime ?? ''));
  return <>
    {warnings(day, sessions, logs).map(w => <p className="warn" key={w}>{w}</p>)}
    {warnings(day, sessions, logs).length > 0 && <small>هشدارها راهنما هستند، نه تشخیص پزشکی.</small>}
    {(['planned', 'done', 'cancelled'] as const).map(st => rows.some(s => s.status === st) && <article key={st}><b>{states[st]}</b>
      {rows.filter(s => s.status === st).map(s => <Link className="item" key={s.id} to="/log" state={{ edit: s.id }}>
        {kinds[s.kind]} {s.startTime} {s.durationMin ? `، ${s.durationMin.toLocaleString('fa')} دقیقه` : ''}</Link>)}
    </article>)}
    {!rows.length && <p>جلسه‌ای برای این روز نیست. از صفحه‌ی «ثبت» اضافه کن.</p>}
  </>;
}
