import 'fake-indexeddb/auto';
import { beforeEach, expect, test } from 'vitest';
import { db } from './database';
import { getExercises, getItems, saveSession } from './sessions';
import { isRealDate } from './dates';
import { exportData, parseBackup } from './backup';
beforeEach(async () => { for (const t of db.tables) await t.clear(); });
test('rejects impossible dates', () => { expect(isRealDate('2027-02-30')).toBe(false); expect(isRealDate('2028-02-29')).toBe(true); });
test('gym session saves, edits, keeps bodyweight sets and exports', async () => {
  const [e] = await getExercises();
  const s = { kind: 'gym' as const, status: 'done' as const, localDate: '2027-01-01' };
  const id = await saveSession(s, [{ exerciseId: e.id, sets: [{ reps: 8, weightKg: 0 }] }]);
  await saveSession(s, [{ exerciseId: e.id, sets: [{ reps: 10, weightKg: 5 }] }], id);
  expect(await getItems(id)).toEqual([{ exerciseId: e.id, sets: [{ reps: 10, weightKg: 5 }] }]);
  expect(() => parseBackup('{}')).toThrow(); parseBackup(JSON.stringify(await exportData()));
});
test('done football needs duration and intensity', async () => {
  await expect(saveSession({ kind: 'football', status: 'done', localDate: '2027-01-01' }, [])).rejects.toThrow();
  expect(await db.training_sessions.count()).toBe(0);
});
