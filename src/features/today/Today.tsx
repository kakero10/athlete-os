import { useEffect, useState } from 'react';
import { list, remove } from '../../db/repo';
import { loadAll, saveRecovery, type RecoveryData, type Session } from '../../db/insights';
import { faDate, todayLocal } from '../../db/dates';
import type { RecoveryLog } from '../../db/types';
import NumInput from '../../ui/NumInput';
import Day from '../../ui/Day';
const fields = [['sleepHours', 'ساعت خواب'], ['fatigue', 'خستگی (۰ تا ۱۰)'], ['soreness', 'کوفتگی (۰ تا ۱۰)'], ['pain', 'درد (۰ تا ۱۰)']] as const;
export default function Today() {
  const day = todayLocal();
  const [sessions, setSessions] = useState<Session[]>([]), [logs, setLogs] = useState<RecoveryLog[]>([]);
  const [draft, setDraft] = useState<RecoveryData & { id?: string }>(), [msg, setMsg] = useState(''), [del, setDel] = useState('');
  const load = async () => { const a = await loadAll(); setSessions(a.sessions); setLogs(await list<RecoveryLog>('recovery_logs')); };
  const run = async (f: () => Promise<unknown>) => { setMsg(''); try { await f(); await load(); } catch (e) { setMsg((e as Error).message); } };
  useEffect(() => { load(); }, []);
  const mine = logs.find(l => l.localDate === day);
  const count = (s: string) => sessions.filter(x => x.localDate === day && x.status === s).length.toLocaleString('fa');
  return <section><h1>امروز</h1><div className="form">
    <b>{faDate(day)}</b>
    <span>{count('done')} انجام‌شده، {count('planned')} در برنامه. {mine ? `خواب: ${mine.sleepHours?.toLocaleString('fa') ?? 'ثبت‌نشده'}، خستگی: ${mine.fatigue?.toLocaleString('fa') ?? 'ثبت‌نشده'}` : 'ریکاوری امروز ثبت نشده.'}</span>
    <Day day={day} sessions={sessions} logs={logs} />
    <h2>ریکاوری</h2>
    {!draft && <button onClick={() => setDraft(mine ?? { localDate: day })}>{mine ? 'ویرایش گزارش امروز' : 'ثبت ریکاوری'}</button>}
    {draft && <div className="form" style={{ padding: 0 }} ref={el => { if (el && !el.dataset.seen) { el.dataset.seen = '1'; el.scrollIntoView(); } }}>
      <label>تاریخ<input type="date" value={draft.localDate} onChange={e => setDraft({ ...draft, localDate: e.target.value })} /><small>{faDate(draft.localDate)}</small></label>
      {fields.map(([k, label]) => <label key={k}>{label}<NumInput value={draft[k]} onChange={v => setDraft({ ...draft, [k]: v })} /></label>)}
      <label>محل درد<input value={draft.painLocation ?? ''} onChange={e => setDraft({ ...draft, painLocation: e.target.value })} /></label>
      <div className="row"><button onClick={() => run(async () => {
        const { localDate, sleepHours, fatigue, soreness, pain, painLocation } = draft;
        await saveRecovery({ localDate, sleepHours, fatigue, soreness, pain, painLocation }, draft.id); setDraft(undefined);
      })}>ذخیره‌ی گزارش</button><button className="ghost" onClick={() => setDraft(undefined)}>انصراف</button></div>
    </div>}
    <p role="alert">{msg}</p>
    {[...logs].sort((a, b) => b.localDate.localeCompare(a.localDate)).map(l => <article key={l.id}>
      <b>{faDate(l.localDate)}</b>
      <span>{fields.filter(([k]) => l[k] !== undefined).map(([k, label]) => `${label.split(' (')[0]}: ${l[k]!.toLocaleString('fa')}`).join('، ')} {l.painLocation}</span>
      <div className="row"><button onClick={() => setDraft(l)}>ویرایش گزارش</button>
        <button className="ghost" onClick={() => del === l.id ? run(() => remove('recovery_logs', l.id)) : setDel(l.id)}>{del === l.id ? 'تأیید حذف' : 'حذف'}</button></div>
    </article>)}
  </div></section>;
}
