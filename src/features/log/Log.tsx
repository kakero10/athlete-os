import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { list, remove } from '../../db/repo';
import { addExercise, getExercises, getItems, saveSession, type Item, type SessionData } from '../../db/sessions';
import { faDate, todayLocal } from '../../db/dates';
import NumInput from '../../ui/NumInput';
import type { Exercise, TrainingSession } from '../../db/types';
const kinds = { gym: 'بدنسازی', football: 'تمرین فوتبال', match: 'مسابقه' };
const states = { planned: 'برنامه‌ریزی‌شده', done: 'انجام‌شده', cancelled: 'لغوشده' };
const groups = ['پا', 'سینه', 'پشت', 'شانه', 'دست', 'میان‌تنه'];
type Draft = { id?: string; data: SessionData; items: Item[] };
const opts = (o: Record<string, string>) => Object.entries(o).map(([v, l]) => <option key={v} value={v}>{l}</option>);
export default function Log() {
  const [rows, setRows] = useState<TrainingSession[]>([]), [ex, setEx] = useState<Exercise[]>([]);
  const [draft, setDraft] = useState<Draft>(), [msg, setMsg] = useState(''), [confirm, setConfirm] = useState('');
  const [name, setName] = useState(''), [group, setGroup] = useState(groups[0]), [busy, setBusy] = useState(false);
  const loc = useLocation(), go = useNavigate();
  const load = async () => {
    setEx(await getExercises());
    setRows((await list<TrainingSession>('training_sessions')).sort((a, b) => (b.localDate + (b.startTime ?? '')).localeCompare(a.localDate + (a.startTime ?? ''))));
  };
  const run = async (f: () => Promise<void>) => { if (busy) return; setBusy(true); setMsg(''); try { await f(); } catch (e) { setMsg((e as Error).message); } finally { setBusy(false); } };
  useEffect(() => { window.scrollTo(0, 0); }, [!draft]);
  useEffect(() => { load().catch(e => setMsg(e.message)); }, []);
  useEffect(() => {
    const id = (loc.state as { edit?: string } | null)?.edit;
    if (!id) return;
    list<TrainingSession>('training_sessions').then(all => { const s = all.find(x => x.id === id); if (s) open(s); });
    go('/log', { replace: true, state: null });
  }, [loc.state]);
  const start = (kind: TrainingSession['kind']) => { setMsg(''); setDraft({ data: { kind, status: 'done', localDate: todayLocal() }, items: [] }); };
  const open = (s: TrainingSession) => run(async () => {
    const { id, createdAt, updatedAt, deletedAt, ...data } = s;
    setDraft({ id, data, items: await getItems(id) });
  });
  if (!draft) return <section><h1>ثبت</h1><div className="form">
    <button onClick={() => start('gym')}>ثبت بدنسازی</button>
    <button onClick={() => start('football')}>ثبت فوتبال یا مسابقه</button>
    <p role="status">{msg}</p>
    {!rows.length && <p>هنوز جلسه‌ای ثبت نشده است.</p>}
    {rows.map(s => <article key={s.id}>
      <b>{kinds[s.kind]}</b><span>{faDate(s.localDate)} {s.startTime}</span><span>{states[s.status]}</span>
      <div className="row"><button onClick={() => open(s)}>جزئیات و ویرایش</button>
        <button className="ghost" onClick={() => confirm === s.id ? run(async () => { await remove('training_sessions', s.id); await load(); }) : setConfirm(s.id)}>{confirm === s.id ? 'تأیید حذف' : 'حذف'}</button></div>
    </article>)}
  </div></section>;
  const { data, items } = draft;
  const set = (c: Partial<SessionData>) => setDraft({ ...draft, data: { ...data, ...c } });
  const setItems = (i: Item[]) => setDraft({ ...draft, items: i });
  const change = (i: number, sets: Item['sets']) => setItems(items.map((x, k) => k === i ? { ...x, sets } : x));
  return <section><h1>{kinds[data.kind]}</h1><div className="form">
    {data.kind !== 'gym' && <label>نوع<select value={data.kind} onChange={e => set({ kind: e.target.value as 'football' | 'match' })}>{opts({ football: kinds.football, match: kinds.match })}</select></label>}
    <label>تاریخ<input type="date" value={data.localDate} onChange={e => set({ localDate: e.target.value })} /><small>{faDate(data.localDate)}</small></label>
    <label>ساعت شروع<input type="time" value={data.startTime ?? ''} onChange={e => set({ startTime: e.target.value || undefined })} /></label>
    <label>وضعیت<select value={data.status} onChange={e => set({ status: e.target.value as TrainingSession['status'] })}>{opts(states)}</select></label>
    <label>مدت (دقیقه)<NumInput value={data.durationMin} onChange={v => set({ durationMin: v })} /></label>
    <label>شدت (۱ تا ۱۰)<NumInput value={data.intensity} onChange={v => set({ intensity: v })} /></label>
    {data.kind === 'gym' && <>
      <small>وزنه‌ی ۰ یعنی تمرین با وزن بدن، بدون وزنه‌ی اضافه.</small>
      {items.map((it, i) => <article key={i}>
        <b>{ex.find(e => e.id === it.exerciseId)?.name}</b>
        {it.sets.map((s, j) => <div className="row" key={j}>
          {(['reps', 'weightKg'] as const).map(k => <label key={k}>{k === 'reps' ? 'تکرار' : s.weightKg === 0 ? 'وزن بدن' : 'وزنه (کیلو)'}
            <NumInput value={k === 'reps' ? s.reps || undefined : s.weightKg} onChange={v => change(i, it.sets.map((x, m) => m === j ? { ...x, [k]: v ?? 0 } : x))} /></label>)}
          <button className="ghost" aria-label="حذف ست" onClick={() => change(i, it.sets.filter((_, m) => m !== j))}>×</button>
        </div>)}
        <div className="row"><button onClick={() => change(i, [...it.sets, { ...(it.sets.at(-1) ?? { reps: 0, weightKg: 0 }) }])}>افزودن ست</button>
          <button className="ghost" onClick={() => setItems(items.filter((_, k) => k !== i))}>حذف حرکت</button></div>
      </article>)}
      <label>افزودن حرکت از فهرست<select value="" onChange={e => setItems([...items, { exerciseId: e.target.value, sets: [{ reps: 0, weightKg: 0 }] }])}>
        <option value="" disabled>انتخاب کنید</option>{ex.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}</select></label>
      <div className="row"><label>حرکت دلخواه<input value={name} onChange={e => setName(e.target.value)} /></label>
        <label>عضله<select value={group} onChange={e => setGroup(e.target.value)}>{groups.map(g => <option key={g}>{g}</option>)}</select></label></div>
      <button onClick={() => name.trim() && run(async () => {
        const e = await addExercise(name.trim(), group); setEx(await getExercises()); setName('');
        setItems([...items, { exerciseId: e.id, sets: [{ reps: 0, weightKg: 0 }] }]);
      })}>ساخت و افزودن حرکت</button>
    </>}
    <label>یادداشت (اختیاری)<textarea value={data.note ?? ''} onChange={e => set({ note: e.target.value })} /></label>
    <p role="alert">{msg}</p>
    <div className="row"><button disabled={busy} onClick={() => run(async () => { await saveSession(data, items, draft.id); await load(); setDraft(undefined); })}>ذخیره‌ی جلسه</button>
      <button className="ghost" onClick={() => { setMsg(''); setDraft(undefined); }}>انصراف</button></div>
  </div></section>;
}
