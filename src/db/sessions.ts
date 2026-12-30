import { db } from './database';
import { create, list, remove, update } from './repo';
import { isRealDate } from './dates';
import type { Exercise, GymSet, SessionExercise, TrainingSession } from './types';
export type SessionData = Omit<TrainingSession, 'id' | 'createdAt' | 'updatedAt' | 'deletedAt'>;
export interface Item { exerciseId: string; sets: { reps: number; weightKg: number }[] }
const defaults: [string, string][] = [['اسکوات', 'پا'], ['لانج', 'پا'], ['ددلیفت', 'پشت'], ['شنا', 'سینه'], ['پرس سینه', 'سینه'], ['بارفیکس', 'پشت'], ['پرس سرشانه', 'شانه'], ['پلانک (ثانیه)', 'میان‌تنه']];
export const addExercise = (name: string, muscleGroup: string) => create<Exercise>('exercises', { name, muscleGroup, isLeg: muscleGroup === 'پا' });
export function getExercises() {
  return db.transaction('rw', db.exercises, async () => {
    if (!(await db.exercises.count())) for (const [n, g] of defaults) await addExercise(n, g);
    return list<Exercise>('exercises');
  });
}
function validate(s: SessionData, items: Item[]) {
  if (!isRealDate(s.localDate)) throw new Error('تاریخ درست نیست');
  if (s.kind !== 'gym' && s.status === 'done' && (!s.durationMin || !s.intensity)) throw new Error('مدت و شدت را وارد کنید');
  if (s.durationMin !== undefined && !(s.durationMin > 0 && s.durationMin <= 1440)) throw new Error('مدت درست نیست');
  if (s.intensity !== undefined && !(s.intensity >= 1 && s.intensity <= 10)) throw new Error('شدت باید از ۱ تا ۱۰ باشد');
  if (s.kind === 'gym' && !items.length) throw new Error('حداقل یک حرکت اضافه کنید');
  for (const i of items) if (!i.sets.length || i.sets.some(x => !Number.isInteger(x.reps) || x.reps < 1 || !(x.weightKg >= 0))) throw new Error('تکرار هر ست را درست وارد کنید');
}
export function saveSession(data: SessionData, items: Item[], id?: string) {
  return db.transaction('rw', db.tables, async () => {
    validate(data, items);
    let sid = id;
    if (sid) {
      await update<TrainingSession>('training_sessions', sid, data);
      for (const r of await list<SessionExercise>('gym_session_exercises')) if (r.sessionId === sid) await remove('gym_session_exercises', r.id);
    } else sid = (await create<TrainingSession>('training_sessions', data)).id;
    for (const [order, i] of items.entries()) {
      const se = await create<SessionExercise>('gym_session_exercises', { sessionId: sid, exerciseId: i.exerciseId, order });
      for (const [n, set] of i.sets.entries()) await create<GymSet>('gym_sets', { sessionExerciseId: se.id, order: n, ...set });
    }
    return sid;
  });
}
export async function getItems(sessionId: string): Promise<Item[]> {
  const sets = await list<GymSet>('gym_sets');
  return (await list<SessionExercise>('gym_session_exercises')).filter(e => e.sessionId === sessionId).sort((a, b) => a.order - b.order)
    .map(e => ({ exerciseId: e.exerciseId, sets: sets.filter(s => s.sessionExerciseId === e.id).sort((a, b) => a.order - b.order).map(({ reps, weightKg }) => ({ reps, weightKg })) }));
}
