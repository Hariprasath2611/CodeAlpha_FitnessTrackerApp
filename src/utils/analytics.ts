import type {
  AnalyticsChartsData,
  AnalyticsDateRange,
  DailyActivityAnalytics,
  DailySeriesPoint,
  WorkoutAnalytics,
} from '../types/analytics';
import type { DailyActivity } from '../types/activity';
import type { Workout } from '../types/workout';
import { enumerateIsoDates, formatShortDateLabel, isValidIsoDate } from './date';

export function roundTo(value: number, decimals = 1): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

/**
 * Deduplicates daily activity records by activityDate (keeping the first encountered record)
 * so duplicate or overlapping date inputs do not skew totals or averages.
 */
export function deduplicateActivitiesByDate(
  activities: readonly DailyActivity[],
): DailyActivity[] {
  const seen = new Map<string, DailyActivity>();
  for (const activity of activities) {
    if (!isValidIsoDate(activity.activityDate)) {
      continue;
    }
    if (!seen.has(activity.activityDate)) {
      seen.set(activity.activityDate, activity);
    }
  }
  return [...seen.values()].sort((a, b) => a.activityDate.localeCompare(b.activityDate));
}

/**
 * Computes analytics strictly from recorded Workout items.
 * Never mixes workout calories with daily activity calories.
 */
export function computeWorkoutAnalytics(
  workouts: readonly Workout[],
  dayCount: number | null = null,
): WorkoutAnalytics {
  const validWorkouts = workouts.filter((item) => isValidIsoDate(item.workoutDate));

  if (validWorkouts.length === 0) {
    return {
      totalWorkouts: 0,
      totalDurationMinutes: 0,
      totalRecordedCalories: 0,
      averageDurationMinutes: null,
      activeWorkoutDays: 0,
      workoutsPerWeek: dayCount !== null && dayCount > 0 ? 0 : null,
      workoutsPerDay: dayCount !== null && dayCount > 0 ? 0 : null,
      mostActiveWorkoutDate: null,
    };
  }

  let totalDurationMinutes = 0;
  let totalRecordedCalories = 0;
  const durationByDate = new Map<string, number>();

  for (const workout of validWorkouts) {
    totalDurationMinutes += workout.durationMinutes;
    totalRecordedCalories += workout.caloriesBurned;
    durationByDate.set(
      workout.workoutDate,
      (durationByDate.get(workout.workoutDate) ?? 0) + workout.durationMinutes,
    );
  }

  let mostActiveWorkoutDate: string | null = null;
  let maxDuration = -1;
  for (const [date, duration] of durationByDate.entries()) {
    if (
      duration > maxDuration ||
      (duration === maxDuration && mostActiveWorkoutDate !== null && date > mostActiveWorkoutDate)
    ) {
      maxDuration = duration;
      mostActiveWorkoutDate = date;
    }
  }

  const totalWorkouts = validWorkouts.length;
  const hasValidDayCount = dayCount !== null && dayCount > 0;

  return {
    totalWorkouts,
    totalDurationMinutes: roundTo(totalDurationMinutes, 1),
    totalRecordedCalories: roundTo(totalRecordedCalories, 1),
    averageDurationMinutes: roundTo(totalDurationMinutes / totalWorkouts, 1),
    activeWorkoutDays: durationByDate.size,
    workoutsPerWeek: hasValidDayCount ? roundTo((totalWorkouts / dayCount) * 7, 1) : null,
    workoutsPerDay: hasValidDayCount ? roundTo(totalWorkouts / dayCount, 2) : null,
    mostActiveWorkoutDate,
  };
}

/**
 * Computes analytics strictly from recorded DailyActivity items.
 * Unrecorded days are tracked separately and never treated as zero activity.
 */
export function computeDailyActivityAnalytics(
  activities: readonly DailyActivity[],
  dayCount: number | null = null,
): DailyActivityAnalytics {
  const unique = deduplicateActivitiesByDate(activities);
  const recordedDays = unique.length;
  const unrecordedDays =
    dayCount !== null && dayCount >= 0 ? Math.max(0, dayCount - recordedDays) : null;

  if (recordedDays === 0) {
    return {
      recordedDays: 0,
      unrecordedDays,
      totalSteps: 0,
      totalDistanceKm: 0,
      totalRecordedCalories: 0,
      totalActiveMinutes: 0,
      averageDailySteps: null,
      averageDailyDistanceKm: null,
      averageActiveMinutes: null,
      mostActiveDate: null,
      mostActiveSteps: null,
    };
  }

  let totalSteps = 0;
  let totalDistanceKm = 0;
  let totalRecordedCalories = 0;
  let totalActiveMinutes = 0;
  let mostActive: DailyActivity = unique[0];

  for (const item of unique) {
    totalSteps += item.steps;
    totalDistanceKm += item.distanceKm;
    totalRecordedCalories += item.caloriesBurned;
    totalActiveMinutes += item.activeMinutes;

    if (
      item.steps > mostActive.steps ||
      (item.steps === mostActive.steps && item.activityDate > mostActive.activityDate)
    ) {
      mostActive = item;
    }
  }

  return {
    recordedDays,
    unrecordedDays,
    totalSteps,
    totalDistanceKm: roundTo(totalDistanceKm, 2),
    totalRecordedCalories: roundTo(totalRecordedCalories, 1),
    totalActiveMinutes,
    averageDailySteps: roundTo(totalSteps / recordedDays, 0),
    averageDailyDistanceKm: roundTo(totalDistanceKm / recordedDays, 2),
    averageActiveMinutes: roundTo(totalActiveMinutes / recordedDays, 1),
    mostActiveDate: mostActive.activityDate,
    mostActiveSteps: mostActive.steps,
  };
}

function buildWorkoutDailyMaps(workouts: readonly Workout[]): {
  durationMap: Map<string, number>;
  countMap: Map<string, number>;
} {
  const durationMap = new Map<string, number>();
  const countMap = new Map<string, number>();

  for (const workout of workouts) {
    if (!isValidIsoDate(workout.workoutDate)) {
      continue;
    }
    durationMap.set(
      workout.workoutDate,
      (durationMap.get(workout.workoutDate) ?? 0) + workout.durationMinutes,
    );
    countMap.set(workout.workoutDate, (countMap.get(workout.workoutDate) ?? 0) + 1);
  }

  return { durationMap, countMap };
}

/**
 * Builds daily time-series arrays for charts. Missing days carry value: null and
 * isMissing: true so visualizations never misrepresent unrecorded days as zero.
 */
export function buildAnalyticsChartsData(
  workouts: readonly Workout[],
  activities: readonly DailyActivity[],
  range: AnalyticsDateRange | null,
): AnalyticsChartsData {
  if (!range) {
    return {
      workoutDurationByDay: [],
      workoutFrequencyByDay: [],
      dailyStepsByDay: [],
      dailyDistanceByDay: [],
    };
  }

  const dates = enumerateIsoDates(range.startDate, range.endDate);
  const { durationMap, countMap } = buildWorkoutDailyMaps(workouts);
  const uniqueActivities = deduplicateActivitiesByDate(activities);
  const activityMap = new Map<string, DailyActivity>();
  for (const activity of uniqueActivities) {
    activityMap.set(activity.activityDate, activity);
  }

  const workoutDurationByDay: DailySeriesPoint[] = [];
  const workoutFrequencyByDay: DailySeriesPoint[] = [];
  const dailyStepsByDay: DailySeriesPoint[] = [];
  const dailyDistanceByDay: DailySeriesPoint[] = [];

  for (const date of dates) {
    const label = formatShortDateLabel(date);
    const duration = durationMap.get(date);
    const count = countMap.get(date);
    const activity = activityMap.get(date);

    workoutDurationByDay.push({
      date,
      label,
      value: duration !== undefined ? roundTo(duration, 1) : null,
      isMissing: duration === undefined,
    });

    workoutFrequencyByDay.push({
      date,
      label,
      value: count !== undefined ? count : null,
      isMissing: count === undefined,
    });

    dailyStepsByDay.push({
      date,
      label,
      value: activity !== undefined ? activity.steps : null,
      isMissing: activity === undefined,
    });

    dailyDistanceByDay.push({
      date,
      label,
      value: activity !== undefined ? roundTo(activity.distanceKm, 2) : null,
      isMissing: activity === undefined,
    });
  }

  return {
    workoutDurationByDay,
    workoutFrequencyByDay,
    dailyStepsByDay,
    dailyDistanceByDay,
  };
}
