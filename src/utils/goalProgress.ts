import type { DailyActivity } from '../types/activity';
import type {
  FitnessGoals,
  FitnessGoalsProgressSummary,
  GoalProgressMetric,
} from '../types/goals';
import type { Workout } from '../types/workout';
import { getActivityForDate } from './activitySummary';
import { roundTo } from './analytics';
import { filterWorkoutsByRange, resolvePresetDateRange } from './analyticsRange';
import { formatLocalIsoDate } from './date';

/**
 * Computes progress toward a positive integer goal.
 * Passing actual = null indicates missing data (no record logged) and never counts as zero.
 */
export function computeGoalMetricProgress(
  target: number,
  actual: number | null,
): GoalProgressMetric {
  if (!Number.isFinite(target) || target <= 0) {
    throw new Error(`Goal target must be a positive finite number. Received: ${String(target)}.`);
  }

  if (actual === null || !Number.isFinite(actual)) {
    return {
      target,
      actual: null,
      remaining: target,
      exceededBy: 0,
      percentCompleted: 0,
      reached: false,
      status: 'no_data',
    };
  }

  const safeActual = Math.max(0, actual);
  const remaining = Math.max(0, target - safeActual);
  const exceededBy = Math.max(0, safeActual - target);
  const percentCompleted = roundTo((safeActual / target) * 100, 0);
  const reached = safeActual >= target;
  const status = safeActual > target ? 'exceeded' : reached ? 'completed' : 'in_progress';

  return {
    target,
    actual: safeActual,
    remaining,
    exceededBy,
    percentCompleted,
    reached,
    status,
  };
}

/**
 * Calculates live progress for all three fitness goals from real persisted records.
 */
export function computeFitnessGoalsProgress(params: {
  readonly goals: FitnessGoals;
  readonly workouts: readonly Workout[];
  readonly activities: readonly DailyActivity[];
  readonly referenceDate?: string;
}): FitnessGoalsProgressSummary {
  const referenceDate = params.referenceDate ?? formatLocalIsoDate();
  const todayActivity = getActivityForDate(params.activities, referenceDate);
  const last7DaysRange = resolvePresetDateRange('7d', referenceDate);
  const weeklyWorkoutCount = filterWorkoutsByRange(params.workouts, last7DaysRange).length;

  return {
    date: referenceDate,
    hasTodayActivityRecord: todayActivity !== null,
    dailySteps: computeGoalMetricProgress(
      params.goals.dailySteps,
      todayActivity ? todayActivity.steps : null,
    ),
    dailyActiveMinutes: computeGoalMetricProgress(
      params.goals.dailyActiveMinutes,
      todayActivity ? todayActivity.activeMinutes : null,
    ),
    weeklyWorkouts: computeGoalMetricProgress(params.goals.weeklyWorkouts, weeklyWorkoutCount),
  };
}
