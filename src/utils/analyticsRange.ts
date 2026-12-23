import type {
  AnalyticsComparisons,
  AnalyticsDateRange,
  AnalyticsPeriodKey,
  CustomRangeValidationResult,
  FitnessAnalyticsSnapshot,
  PeriodComparisonMetric,
} from '../types/analytics';
import type { DailyActivity } from '../types/activity';
import type { Workout } from '../types/workout';
import {
  buildAnalyticsChartsData,
  computeDailyActivityAnalytics,
  computeWorkoutAnalytics,
  roundTo,
} from './analytics';
import { countInclusiveDays, formatLocalIsoDate, isValidIsoDate, shiftIsoDate } from './date';

export const ANALYTICS_PERIOD_LABELS: Readonly<Record<AnalyticsPeriodKey, string>> = {
  '7d': 'Last 7 days',
  '30d': 'Last 30 days',
  '90d': 'Last 90 days',
  all: 'All records',
  custom: 'Custom range',
};

export function validateCustomDateRange(
  startDate: string,
  endDate: string,
): CustomRangeValidationResult {
  const trimmedStart = startDate.trim();
  const trimmedEnd = endDate.trim();

  if (trimmedStart.length === 0 || trimmedEnd.length === 0) {
    return { ok: false, error: 'Both start date and end date are required (YYYY-MM-DD).' };
  }
  if (!isValidIsoDate(trimmedStart)) {
    return { ok: false, error: 'Start date must be a valid YYYY-MM-DD calendar date.' };
  }
  if (!isValidIsoDate(trimmedEnd)) {
    return { ok: false, error: 'End date must be a valid YYYY-MM-DD calendar date.' };
  }
  if (trimmedEnd < trimmedStart) {
    return { ok: false, error: 'End date must not be earlier than start date.' };
  }

  return {
    ok: true,
    range: { startDate: trimmedStart, endDate: trimmedEnd },
  };
}

export function resolvePresetDateRange(
  period: Exclude<AnalyticsPeriodKey, 'all' | 'custom'>,
  referenceDate: string = formatLocalIsoDate(),
): AnalyticsDateRange {
  const days = period === '7d' ? 7 : period === '30d' ? 30 : 90;
  return {
    startDate: shiftIsoDate(referenceDate, -(days - 1)),
    endDate: referenceDate,
  };
}

export function resolveAllRecordsRange(
  workouts: readonly Workout[],
  activities: readonly DailyActivity[],
): AnalyticsDateRange | null {
  const dates: string[] = [];

  for (const workout of workouts) {
    if (isValidIsoDate(workout.workoutDate)) {
      dates.push(workout.workoutDate);
    }
  }
  for (const activity of activities) {
    if (isValidIsoDate(activity.activityDate)) {
      dates.push(activity.activityDate);
    }
  }

  if (dates.length === 0) {
    return null;
  }

  dates.sort();
  return {
    startDate: dates[0],
    endDate: dates[dates.length - 1],
  };
}

export function resolvePreviousPeriodRange(range: AnalyticsDateRange): AnalyticsDateRange {
  const dayCount = countInclusiveDays(range.startDate, range.endDate);
  const endDate = shiftIsoDate(range.startDate, -1);
  const startDate = shiftIsoDate(endDate, -(dayCount - 1));
  return { startDate, endDate };
}

export function filterWorkoutsByRange(
  workouts: readonly Workout[],
  range: AnalyticsDateRange | null,
): Workout[] {
  if (!range) {
    return [];
  }
  return workouts.filter(
    (item) =>
      isValidIsoDate(item.workoutDate) &&
      item.workoutDate >= range.startDate &&
      item.workoutDate <= range.endDate,
  );
}

export function filterActivitiesByRange(
  activities: readonly DailyActivity[],
  range: AnalyticsDateRange | null,
): DailyActivity[] {
  if (!range) {
    return [];
  }
  return activities.filter(
    (item) =>
      isValidIsoDate(item.activityDate) &&
      item.activityDate >= range.startDate &&
      item.activityDate <= range.endDate,
  );
}

export function computePeriodMetricComparison(
  currentValue: number | null,
  previousValue: number | null,
  decimals = 1,
): PeriodComparisonMetric {
  if (currentValue === null) {
    return {
      currentValue: null,
      previousValue: previousValue !== null ? roundTo(previousValue, decimals) : null,
      absoluteDelta: null,
      percentageDelta: null,
      status: 'insufficient_data',
    };
  }

  const roundedCurrent = roundTo(currentValue, decimals);

  if (previousValue === null || previousValue === 0) {
    return {
      currentValue: roundedCurrent,
      previousValue: previousValue !== null ? roundTo(previousValue, decimals) : null,
      absoluteDelta: previousValue !== null ? roundTo(roundedCurrent - previousValue, decimals) : null,
      percentageDelta: null,
      status: 'no_previous_baseline',
    };
  }

  const roundedPrevious = roundTo(previousValue, decimals);
  const absoluteDelta = roundTo(roundedCurrent - roundedPrevious, decimals);
  const percentageDelta = roundTo(((roundedCurrent - roundedPrevious) / roundedPrevious) * 100, 1);

  return {
    currentValue: roundedCurrent,
    previousValue: roundedPrevious,
    absoluteDelta,
    percentageDelta,
    status: 'available',
  };
}

export function computePeriodComparisons(
  allWorkouts: readonly Workout[],
  allActivities: readonly DailyActivity[],
  currentRange: AnalyticsDateRange,
): AnalyticsComparisons {
  const dayCount = countInclusiveDays(currentRange.startDate, currentRange.endDate);
  const previousRange = resolvePreviousPeriodRange(currentRange);

  const currentWorkouts = computeWorkoutAnalytics(
    filterWorkoutsByRange(allWorkouts, currentRange),
    dayCount,
  );
  const previousWorkouts = computeWorkoutAnalytics(
    filterWorkoutsByRange(allWorkouts, previousRange),
    dayCount,
  );

  const currentActivity = computeDailyActivityAnalytics(
    filterActivitiesByRange(allActivities, currentRange),
    dayCount,
  );
  const previousActivity = computeDailyActivityAnalytics(
    filterActivitiesByRange(allActivities, previousRange),
    dayCount,
  );

  return {
    previousRange,
    workoutCount: computePeriodMetricComparison(
      currentWorkouts.totalWorkouts,
      previousWorkouts.totalWorkouts,
      0,
    ),
    workoutDurationMinutes: computePeriodMetricComparison(
      currentWorkouts.totalDurationMinutes,
      previousWorkouts.totalDurationMinutes,
      1,
    ),
    workoutCalories: computePeriodMetricComparison(
      currentWorkouts.totalRecordedCalories,
      previousWorkouts.totalRecordedCalories,
      1,
    ),
    averageDailySteps: computePeriodMetricComparison(
      currentActivity.averageDailySteps,
      previousActivity.averageDailySteps,
      0,
    ),
    totalActivityDistanceKm: computePeriodMetricComparison(
      currentActivity.recordedDays > 0 ? currentActivity.totalDistanceKm : null,
      previousActivity.recordedDays > 0 ? previousActivity.totalDistanceKm : null,
      2,
    ),
    averageActiveMinutes: computePeriodMetricComparison(
      currentActivity.averageActiveMinutes,
      previousActivity.averageActiveMinutes,
      1,
    ),
  };
}

export function buildFitnessAnalyticsSnapshot(params: {
  readonly period: AnalyticsPeriodKey;
  readonly workouts: readonly Workout[];
  readonly activities: readonly DailyActivity[];
  readonly customRange?: AnalyticsDateRange | null;
  readonly referenceDate?: string;
}): FitnessAnalyticsSnapshot {
  const { period, workouts, activities, customRange = null } = params;
  const referenceDate = params.referenceDate ?? formatLocalIsoDate();

  let range: AnalyticsDateRange | null = null;
  if (period === 'all') {
    range = resolveAllRecordsRange(workouts, activities);
  } else if (period === 'custom') {
    range = customRange;
  } else {
    range = resolvePresetDateRange(period, referenceDate);
  }

  const dayCount = range ? countInclusiveDays(range.startDate, range.endDate) : null;
  const scopedWorkouts = filterWorkoutsByRange(workouts, range);
  const scopedActivities = filterActivitiesByRange(activities, range);

  const workoutAnalytics = computeWorkoutAnalytics(scopedWorkouts, dayCount);
  const activityAnalytics = computeDailyActivityAnalytics(scopedActivities, dayCount);
  const comparisons =
    range && period !== 'all'
      ? computePeriodComparisons(workouts, activities, range)
      : null;
  const charts = buildAnalyticsChartsData(scopedWorkouts, scopedActivities, range);

  return {
    period,
    range,
    dayCount,
    workouts: workoutAnalytics,
    activity: activityAnalytics,
    comparisons,
    charts,
  };
}
