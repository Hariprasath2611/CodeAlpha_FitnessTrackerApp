import { GOAL_LIMITS } from '../constants/goals';
import type { FitnessGoals, FitnessGoalsRow } from '../types/goals';
import { isValidIsoTimestamp } from '../utils/date';
import { DatabaseError } from '../utils/errors';

function isValidGoalInt(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;
}

/**
 * Validates and maps a raw SQLite fitness_goals row into a typed FitnessGoals model.
 */
export function mapFitnessGoalsRow(row: FitnessGoalsRow): FitnessGoals {
  if (typeof row.id !== 'string' || row.id.trim().length === 0) {
    throw new DatabaseError('DATA_CORRUPTION', 'Fitness goals row contains an invalid id.');
  }
  if (!isValidGoalInt(row.daily_steps, GOAL_LIMITS.dailySteps.min, GOAL_LIMITS.dailySteps.max)) {
    throw new DatabaseError('DATA_CORRUPTION', 'Fitness goals row contains invalid daily_steps.');
  }
  if (
    !isValidGoalInt(
      row.daily_active_minutes,
      GOAL_LIMITS.dailyActiveMinutes.min,
      GOAL_LIMITS.dailyActiveMinutes.max,
    )
  ) {
    throw new DatabaseError(
      'DATA_CORRUPTION',
      'Fitness goals row contains invalid daily_active_minutes.',
    );
  }
  if (
    !isValidGoalInt(
      row.weekly_workouts,
      GOAL_LIMITS.weeklyWorkouts.min,
      GOAL_LIMITS.weeklyWorkouts.max,
    )
  ) {
    throw new DatabaseError(
      'DATA_CORRUPTION',
      'Fitness goals row contains invalid weekly_workouts.',
    );
  }
  if (typeof row.updated_at !== 'string' || !isValidIsoTimestamp(row.updated_at)) {
    throw new DatabaseError(
      'DATA_CORRUPTION',
      'Fitness goals row contains an invalid updated_at timestamp.',
    );
  }

  return {
    id: row.id,
    dailySteps: row.daily_steps,
    dailyActiveMinutes: row.daily_active_minutes,
    weeklyWorkouts: row.weekly_workouts,
    updatedAt: row.updated_at,
  };
}
