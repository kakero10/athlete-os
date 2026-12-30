import { isRealDate } from './dates';
import { db, SCHEMA_VERSION } from './database';
type Row = Record<string, unknown>;
export interface Backup { app: 'athlete-os'; schemaVersion: number; exportedAt: string; data: Record<string, Row[]> }
type Check = (v: unknown) => boolean;
const str: Check = v => typeof v === 'string' && v.length > 0;
const num: Check = v => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const date: Check = v => isRealDate(v);
const bool: Check = v => typeof v === 'boolean';
const oneOf = (...a: string[]): Check => v => a.includes(v as string);
const opt = (c: Check): Check => v => v === undefined || c(v);
const range = (min: number, max: number): Check => v => num(v) && (v as number) >= min && (v as number) <= max;
const rules: Record<string, Record<string, Check>> = {
  profile: { displayName: str, goal: opt(v => typeof v === 'string') },
  training_sessions: { kind: oneOf('gym', 'football', 'match'), status: oneOf('planned', 'done', 'cancelled'), localDate: date,
    startTime: opt(str), durationMin: opt(range(0, 1440)), intensity: opt(range(1, 10)), note: opt(v => typeof v === 'string') },
  exercises: { name: str, muscleGroup: str, isLeg: bool },
  gym_session_exercises: { sessionId: str, exerciseId: str, order: num },
  gym_sets: { sessionExerciseId: str, order: num, reps: num, weightKg: num },
  recovery_logs: { localDate: date, sleepHours: opt(range(0, 24)), fatigue: opt(range(0, 10)), soreness: opt(range(0, 10)), pain: opt(range(0, 10)), painLocation: opt(v => typeof v === 'string') }
};
const base: Record<string, Check> = { id: str, createdAt: str, updatedAt: str, deletedAt: v => v === null || str(v) };
const links = [['gym_session_exercises', 'sessionId', 'training_sessions'], ['gym_session_exercises', 'exerciseId', 'exercises'], ['gym_sets', 'sessionExerciseId', 'gym_session_exercises']];
export async function exportData(): Promise<Backup> {
  const data: Record<string, Row[]> = {};
  await db.transaction('r', db.tables, async () => { for (const t of db.tables) data[t.name] = await t.toArray(); });
  return { app: 'athlete-os', schemaVersion: SCHEMA_VERSION, exportedAt: new Date().toISOString(), data };
}
export function parseBackup(text: string): Backup {
  let b: Backup;
  try { b = JSON.parse(text); } catch { throw new Error('فایل JSON معتبر نیست'); }
  if (b?.app !== 'athlete-os' || !b.data) throw new Error('این فایل پشتیبان این برنامه نیست');
  if (![1, SCHEMA_VERSION].includes(b.schemaVersion)) throw new Error('نسخه‌ی پشتیبان پشتیبانی نمی‌شود');
  for (const [name, rule] of Object.entries(rules)) {
    const rows = b.data[name];
    if (!Array.isArray(rows)) throw new Error(`بخش ${name} وجود ندارد`);
    const ids = new Set<unknown>();
    for (const r of rows) {
      for (const [k, check] of Object.entries({ ...base, ...rule }))
        if (!r || !check(r[k])) throw new Error(`مقدار نامعتبر در ${name}.${k}`);
      if (ids.has(r.id)) throw new Error(`شناسه‌ی تکراری در ${name}`);
      ids.add(r.id);
    }
  }
  for (const [from, key, to] of links) {
    const ids = new Set(b.data[to].map(r => r.id));
    if (b.data[from].some(r => !ids.has(r[key]))) throw new Error(`ارتباط ناقص در ${from}`);
  }
  return b;
}
export async function importData(text: string) {
  const b = parseBackup(text);
  await db.transaction('rw', db.tables, async () => {
    for (const t of db.tables) { await t.clear(); await t.bulkAdd(b.data[t.name]); }
  });
}
