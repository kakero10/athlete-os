import { list, create, update } from './repo';
import { getItems } from './sessions';
import { isRealDate } from './dates';
import type { Exercise, RecoveryLog, TrainingSession } from './types';
export type Session = TrainingSession & { leg: boolean };
export const shift = (d: string, n: number) => new Date(Date.parse(d) + n * 86400000).toISOString().slice(0, 10);
export async function loadAll() {
  const legs = new Set((await list<Exercise>('exercises')).filter(e => e.isLeg).map(e => e.id));
  const sessions: Session[] = [];
  for (const s of await list<TrainingSession>('training_sessions'))
    sessions.push({ ...s, leg: s.kind === 'gym' && (await getItems(s.id)).some(i => legs.has(i.exerciseId)) });
  return { sessions, logs: await list<RecoveryLog>('recovery_logs') };
}
export function warnings(day: string, sessions: Session[], logs: RecoveryLog[]) {
  const active = sessions.filter(s => s.status !== 'cancelled');
  const hard = (d: string) => active.filter(s => s.localDate === d && (s.intensity ?? 0) >= 7);
  const today = active.filter(s => s.localDate === day), out: string[] = [];
  const match = active.some(s => s.kind === 'match' && (s.localDate === day || s.localDate === shift(day, 1)));
  if (match && today.some(s => s.leg && (s.intensity ?? 7) >= 7)) out.push('تمرین سنگین پا نزدیک مسابقه است؛ سبک‌تر کردن یا جابه‌جایی آن را در نظر بگیر.');
  if (hard(day).length > 1) out.push('بیش از یک جلسه‌ی پرشدت در این روز است.');
  if ([0, 1, 2].every(n => hard(shift(day, -n)).length)) out.push('سه روز پشت سر هم تمرین پرشدت داری؛ یک روز استراحت را در نظر بگیر.');
  const log = logs.find(l => l.localDate === day);
  if ((log?.pain ?? 0) >= 4 || (log?.soreness ?? 0) >= 7) out.push('درد یا کوفتگی زیاد ثبت شده؛ استراحت کن و با مربی یا پزشک مشورت کن.');
  return out;
}
export type RecoveryData = Pick<RecoveryLog, 'localDate' | 'sleepHours' | 'fatigue' | 'soreness' | 'pain' | 'painLocation'>;
export async function saveRecovery(d: RecoveryData, id?: string) {
  if (!isRealDate(d.localDate)) throw new Error('تاریخ درست نیست');
  if (d.sleepHours !== undefined && !(d.sleepHours >= 0 && d.sleepHours <= 24)) throw new Error('خواب باید از ۰ تا ۲۴ ساعت باشد');
  if ([d.fatigue, d.soreness, d.pain].some(v => v !== undefined && !(v >= 0 && v <= 10))) throw new Error('مقدارها باید از ۰ تا ۱۰ باشند');
  if ((await list<RecoveryLog>('recovery_logs')).some(l => l.localDate === d.localDate && l.id !== id)) throw new Error('برای این روز گزارش داری؛ همان را ویرایش کن');
  if (id) await update<RecoveryLog>('recovery_logs', id, d); else await create<RecoveryLog>('recovery_logs', d);
}
