export type AnalyticsPeriodKey = '7d' | '30d' | '90d' | 'all' | 'custom';

export interface AnalyticsDateRange {
  readonly startDate: string;
  readonly endDate: string;
}

export interface CustomRangeValidationResult {
  readonly ok: boolean;
  readonly range?: AnalyticsDateRange;
  readonly error?: string;
}

export interface WorkoutAnalytics {
  readonly totalWorkouts: number;
  readonly totalDurationMinutes: number;
  readonly totalRecordedCalories: number;
  readonly averageDurationMinutes: number | null;
  readonly activeWorkoutDays: number;
  /** Average workouts per 7-day window when range day count is known. */
  readonly workoutsPerWeek: number | null;
  /** Average workouts per calendar day when range day count is known. */
  readonly workoutsPerDay: number | null;
  readonly mostActiveWorkoutDate: string | null;
}

export interface DailyActivityAnalytics {
  readonly recordedDays: number;
  readonly unrecordedDays: number | null;
  readonly totalSteps: number;
  readonly totalDistanceKm: number;
  readonly totalRecordedCalories: number;
  readonly totalActiveMinutes: number;
  readonly averageDailySteps: number | null;
  readonly averageDailyDistanceKm: number | null;
  readonly averageActiveMinutes: number | null;
  readonly mostActiveDate: string | null;
  readonly mostActiveSteps: number | null;
}

export interface PeriodComparisonMetric {
  readonly currentValue: number | null;
  readonly previousValue: number | null;
  readonly absoluteDelta: number | null;
  /** Null when previous period value is missing or 0 (avoids division by zero). */
  readonly percentageDelta: number | null;
  readonly status: 'available' | 'no_previous_baseline' | 'insufficient_data';
}

export interface AnalyticsComparisons {
  readonly previousRange: AnalyticsDateRange | null;
  readonly workoutCount: PeriodComparisonMetric;
  readonly workoutDurationMinutes: PeriodComparisonMetric;
  readonly workoutCalories: PeriodComparisonMetric;
  readonly averageDailySteps: PeriodComparisonMetric;
  readonly totalActivityDistanceKm: PeriodComparisonMetric;
  readonly averageActiveMinutes: PeriodComparisonMetric;
}

export interface DailySeriesPoint {
  readonly date: string;
  /** Short X-axis label such as MM-DD. */
  readonly label: string;
  /** Null explicitly denotes missing data (no record logged for that day). */
  readonly value: number | null;
  readonly isMissing: boolean;
}

export interface AnalyticsChartsData {
  readonly workoutDurationByDay: readonly DailySeriesPoint[];
  readonly workoutFrequencyByDay: readonly DailySeriesPoint[];
  readonly dailyStepsByDay: readonly DailySeriesPoint[];
  readonly dailyDistanceByDay: readonly DailySeriesPoint[];
}

export interface FitnessAnalyticsSnapshot {
  readonly period: AnalyticsPeriodKey;
  readonly range: AnalyticsDateRange | null;
  readonly dayCount: number | null;
  readonly workouts: WorkoutAnalytics;
  readonly activity: DailyActivityAnalytics;
  readonly comparisons: AnalyticsComparisons | null;
  readonly charts: AnalyticsChartsData;
}

export interface AnalyticsLoadResult {
  readonly workouts: readonly import('./workout').Workout[];
  readonly activities: readonly import('./activity').DailyActivity[];
  readonly workoutsError: string | null;
  readonly activitiesError: string | null;
}
