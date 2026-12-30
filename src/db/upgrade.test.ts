import 'fake-indexeddb/auto';
import { expect, test } from 'vitest';
import Dexie from 'dexie';
const stores = { profile: 'id', training_sessions: 'id, localDate', exercises: 'id, name', gym_session_exercises: 'id, sessionId', gym_sets: 'id, sessionExerciseId', recovery_logs: 'id, localDate' };
test('every v1 table keeps its rows unchanged after upgrade', async () => {
  const old = new Dexie('athlete-os'); old.version(1).stores(stores);
  for (const n of Object.keys(stores)) await old.table(n).add({ id: n, keep: 1 });
  old.close();
  const { db } = await import('./database');
  for (const n of Object.keys(stores)) expect(await db.table(n).get(n)).toEqual({ id: n, keep: 1 });
  expect(db.verno).toBe(2);
});
