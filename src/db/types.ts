export interface Base { id: string; createdAt: string; updatedAt: string; deletedAt: string | null }
export interface Profile extends Base { displayName: string; goal?: string }
export interface TrainingSession extends Base {
  kind: 'gym' | 'football' | 'match'; status: 'planned' | 'done' | 'cancelled';
  localDate: string; startTime?: string; durationMin?: number; intensity?: number; note?: string;
}
export interface Exercise extends Base { name: string; muscleGroup: string; isLeg: boolean }
export interface SessionExercise extends Base { sessionId: string; exerciseId: string; order: number }
export interface GymSet extends Base { sessionExerciseId: string; order: number; reps: number; weightKg: number }
export interface RecoveryLog extends Base { localDate: string; sleepHours?: number; fatigue?: number; soreness?: number; pain?: number; painLocation?: string }
