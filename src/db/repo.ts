import { db, newRecord } from './database';
import type { Base, Profile } from './types';
export type TableName = 'profile' | 'training_sessions' | 'exercises' | 'gym_session_exercises' | 'gym_sets' | 'recovery_logs';
const t = (n: TableName) => db.table(n);
export async function create<R extends Base>(n: TableName, data: Omit<R, keyof Base>): Promise<R> {
  const row = { ...data, ...newRecord() } as R; await t(n).add(row); return row;
}
export async function list<R extends Base>(n: TableName): Promise<R[]> {
  return ((await t(n).toArray()) as R[]).filter(r => !r.deletedAt);
}
export async function update<R extends Base>(n: TableName, id: string, changes: Partial<Omit<R, keyof Base>>) {
  if (!(await t(n).update(id, { ...changes, updatedAt: new Date().toISOString() }))) throw new Error('رکورد پیدا نشد');
}
const children: Partial<Record<TableName, [TableName, string]>> = {
  training_sessions: ['gym_session_exercises', 'sessionId'], gym_session_exercises: ['gym_sets', 'sessionExerciseId']
};
export function remove(n: TableName, id: string) {
  return db.transaction('rw', db.tables, async () => {
    const del = async (name: TableName, rowId: string): Promise<void> => {
      const now = new Date().toISOString();
      await t(name).update(rowId, { deletedAt: now, updatedAt: now });
      const c = children[name];
      if (c) for (const r of await t(c[0]).where(c[1]).equals(rowId).toArray()) if (!r.deletedAt) await del(c[0], r.id);
    };
    await del(n, id);
  });
}
export const getProfile = async () => (await list<Profile>('profile'))[0];
export async function saveProfile(data: { displayName: string; goal?: string }) {
  const p = await getProfile();
  if (p) await update<Profile>('profile', p.id, data); else await create<Profile>('profile', data);
}
