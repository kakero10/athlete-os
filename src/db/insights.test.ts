import 'fake-indexeddb/auto';
import { expect, test } from 'vitest';
import Dexie from 'dexie';
import { saveRecovery, warnings, type Session } from './insights';
import { parseBackup } from './backup';
test('v1 data survives the upgrade', async () => {
  const old = new Dexie('athlete-os'); old.version(1).stores({ profile: 'id' });
  await old.table('profile').add({ id: 'p' }); old.close();
  const { db } = await import('./database');
  expect(await db.profile.get('p')).toBeTruthy();
});
test('v1 backups still restore', () => {
  const data = { profile: [], training_sessions: [], exercises: [], gym_session_exercises: [], gym_sets: [], recovery_logs: [] };
  expect(parseBackup(JSON.stringify({ app: 'athlete-os', schemaVersion: 1, data })).schemaVersion).toBe(1);
});
test('all four warnings, and cancelled sessions ignored', () => {
  const s = (localDate: string, over = {}) => ({ localDate, kind: 'gym', status: 'done', intensity: 8, leg: true, ...over }) as Session;
  const all = [s('2027-01-01'), s('2027-01-02'), s('2027-01-03'), s('2027-01-03'), s('2027-01-04', { kind: 'match', leg: false })];
  expect(warnings('2027-01-03', all, [{ localDate: '2027-01-03', pain: 6 } as never]).length).toBe(4);
  expect(warnings('2027-01-03', all.map(x => ({ ...x, status: 'cancelled' as const })), [])).toEqual([]);
});
test('one recovery log per day', async () => {
  await saveRecovery({ localDate: '2027-02-01' });
  await expect(saveRecovery({ localDate: '2027-02-01' })).rejects.toThrow();
});
