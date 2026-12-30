import Dexie, { type EntityTable } from 'dexie';
import type * as T from './types';
export const SCHEMA_VERSION = 2;
export const db = new Dexie('athlete-os') as Dexie & {
  profile: EntityTable<T.Profile, 'id'>;
  training_sessions: EntityTable<T.TrainingSession, 'id'>;
  exercises: EntityTable<T.Exercise, 'id'>;
  gym_session_exercises: EntityTable<T.SessionExercise, 'id'>;
  gym_sets: EntityTable<T.GymSet, 'id'>;
  recovery_logs: EntityTable<T.RecoveryLog, 'id'>;
};
// v2 adds the optional recovery_logs.painLocation; indexes are unchanged, so v1 rows are kept as is
db.version(1).stores({
  profile: 'id', training_sessions: 'id, localDate', exercises: 'id, name',
  gym_session_exercises: 'id, sessionId', gym_sets: 'id, sessionExerciseId', recovery_logs: 'id, localDate'
});
db.version(SCHEMA_VERSION).stores({});
export function newRecord() {
  const now = new Date().toISOString();
  return { id: crypto.randomUUID(), createdAt: now, updatedAt: now, deletedAt: null };
}
