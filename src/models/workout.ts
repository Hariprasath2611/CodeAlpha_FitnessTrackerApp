import { isWorkoutCategory } from '../constants/workouts';
import type { Workout, WorkoutRow } from '../types/workout';
import { isValidIsoDate, isValidIsoTimestamp } from '../utils/date';
import { DatabaseError } from '../utils/errors';

/**
 * Maps a raw SQLite workout row into a validated, immutable Workout model.
 * Throws DatabaseError(DATA_CORRUPTION) instead of using unsafe type casts.
 */
export function mapWorkoutRow(row: WorkoutRow): Workout {
  if (typeof row.id !== 'string' || row.id.trim().length === 0) {
    throw new DatabaseError('DATA_CORRUPTION', 'Workout row contains an invalid id.');
  }
  if (typeof row.name !== 'string' || row.name.trim().length === 0) {
    throw new DatabaseError('DATA_CORRUPTION', `Workout "${row.id}" contains an invalid name.`);
  }
  if (typeof row.category !== 'string' || !isWorkoutCategory(row.category)) {
    throw new DatabaseError(
      'DATA_CORRUPTION',
      `Workout "${row.id}" contains an unknown category: "${String(row.category)}".`,
    );
  }
  if (typeof row.duration_minutes !== 'number' || !Number.isFinite(row.duration_minutes) || row.duration_minutes <= 0) {
    throw new DatabaseError(
      'DATA_CORRUPTION',
      `Workout "${row.id}" contains an invalid duration_minutes value.`,
    );
  }
  if (typeof row.calories_burned !== 'number' || !Number.isFinite(row.calories_burned) || row.calories_burned < 0) {
    throw new DatabaseError(
      'DATA_CORRUPTION',
      `Workout "${row.id}" contains an invalid calories_burned value.`,
    );
  }
  if (typeof row.workout_date !== 'string' || !isValidIsoDate(row.workout_date)) {
    throw new DatabaseError(
      'DATA_CORRUPTION',
      `Workout "${row.id}" contains an invalid workout_date value.`,
    );
  }
  if (row.notes !== null && typeof row.notes !== 'string') {
    throw new DatabaseError('DATA_CORRUPTION', `Workout "${row.id}" contains an invalid notes value.`);
  }
  if (typeof row.created_at !== 'string' || !isValidIsoTimestamp(row.created_at)) {
    throw new DatabaseError(
      'DATA_CORRUPTION',
      `Workout "${row.id}" contains an invalid created_at timestamp.`,
    );
  }

  return {
    id: row.id,
    name: row.name,
    category: row.category,
    durationMinutes: row.duration_minutes,
    caloriesBurned: row.calories_burned,
    workoutDate: row.workout_date,
    notes: row.notes,
    createdAt: row.created_at,
  };
}
