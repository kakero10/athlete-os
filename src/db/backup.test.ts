import 'fake-indexeddb/auto';
import { beforeEach, expect, test } from 'vitest';
import { db } from './database';
import { create, list, remove, saveProfile, getProfile } from './repo';
import { exportData, importData } from './backup';
import type { TrainingSession } from './types';
beforeEach(async () => { for (const t of db.tables) await t.clear(); });
test('profile is created then edited, not duplicated', async () => {
  await saveProfile({ displayName: 'a' }); await saveProfile({ displayName: 'b' });
  expect((await getProfile())?.displayName).toBe('b'); expect(await db.profile.count()).toBe(1);
});
test('deleting a session cascades softly', async () => {
  const s = await create<TrainingSession>('training_sessions', { kind: 'gym', status: 'done', localDate: '2027-01-01' });
  const e = await create('gym_session_exercises', { sessionId: s.id, exerciseId: 'x', order: 0 } as never);
  await create('gym_sets', { sessionExerciseId: e.id, order: 0, reps: 8, weightKg: 20 } as never);
  await remove('training_sessions', s.id);
  expect(await list('gym_sets')).toEqual([]); expect(await db.gym_sets.count()).toBe(1);
});
test('backup round trip restores data', async () => {
  await saveProfile({ displayName: 'a' }); const json = JSON.stringify(await exportData());
  await db.profile.clear(); await importData(json);
  expect((await getProfile())?.displayName).toBe('a');
});
test('invalid backup leaves data untouched', async () => {
  await saveProfile({ displayName: 'keep' }); const b = await exportData(); b.data.profile[0].displayName = 5;
  await expect(importData(JSON.stringify(b))).rejects.toThrow();
  await expect(importData('nope')).rejects.toThrow();
  expect((await getProfile())?.displayName).toBe('keep');
});
