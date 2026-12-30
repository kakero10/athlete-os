import { useEffect, useState } from 'react';
import { getProfile, saveProfile } from '../../db/repo';
import { exportData, importData, parseBackup } from '../../db/backup';
export default function Profile() {
  const [name, setName] = useState(''), [goal, setGoal] = useState('');
  const [ready, setReady] = useState(false);
  const [msg, setMsg] = useState(''), [json, setJson] = useState(''), [pending, setPending] = useState('');
  const load = async () => { const p = await getProfile(); setName(p?.displayName ?? ''); setGoal(p?.goal ?? ''); };
  const run = async (f: () => Promise<void>) => { try { await f(); } catch (e) { setMsg((e as Error).message); } };
  useEffect(() => { run(async () => { await load(); setReady(true); }); }, []);
  const save = () => run(async () => {
    if (!name.trim()) throw new Error('نام را بنویسید');
    await saveProfile({ displayName: name.trim(), goal: goal.trim() }); setMsg('ذخیره شد');
  });
  const download = () => run(async () => {
    const text = JSON.stringify(await exportData()); setJson(text);
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    a.download = 'athlete-os-backup.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  const check = (text: string) => run(async () => { setPending(''); parseBackup(text); setPending(text); setMsg('فایل معتبر است'); });
  return <section><h1>پروفایل</h1><div className="form">
    <label>نام<input disabled={!ready} value={name} maxLength={40} onChange={e => setName(e.target.value)} /></label>
    <label>هدف ورزشی (اختیاری)<input disabled={!ready} value={goal} maxLength={120} onChange={e => setGoal(e.target.value)} /></label>
    <button onClick={save}>ذخیره‌ی پروفایل</button>
    <h2>پشتیبان</h2>
    <button onClick={download}>دریافت فایل پشتیبان</button>
    {json && <label>اگر دانلود نشد، این متن را کپی کنید<textarea readOnly dir="ltr" value={json} onFocus={e => e.target.select()} /></label>}
    <label>بازیابی از فایل<input type="file" accept=".json,application/json" onChange={e => { const f = e.target.files?.[0]; if (f) f.text().then(check); e.target.value = ''; }} /></label>
    <label>یا متن پشتیبان را اینجا بچسبانید<textarea dir="ltr" onChange={e => e.target.value && check(e.target.value)} /></label>
    {pending && <button onClick={() => run(async () => { await importData(pending); setPending(''); await load(); setMsg('بازیابی شد'); })}>جایگزینی همه‌ی اطلاعات فعلی</button>}
    <p role="status">{msg}</p>
  </div></section>;
}
