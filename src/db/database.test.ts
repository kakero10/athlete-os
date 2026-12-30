import 'fake-indexeddb/auto';
import { expect, test } from 'vitest';
import { db, newRecord } from './database';
test('stores and reads a session by local date', async () => {
  await db.training_sessions.add({ ...newRecord(), kind: 'football', status: 'done', localDate: '2027-01-01' });
  expect(await db.training_sessions.where('localDate').equals('2027-01-01').count()).toBe(1);
  expect(db.tables.length).toBe(6);
});
