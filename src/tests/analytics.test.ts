import type { DailyActivity, Workout } from '../types';
import {
  buildAnalyticsChartsData,
  buildFitnessAnalyticsSnapshot,
  computeDailyActivityAnalytics,
  computePeriodComparisons,
  computePeriodMetricComparison,
  computeWorkoutAnalytics,
  countInclusiveDays,
  deduplicateActivitiesByDate,
  enumerateIsoDates,
  filterActivitiesByRange,
  filterWorkoutsByRange,
  resolvePresetDateRange,
  resolvePreviousPeriodRange,
  roundTo,
  shiftIsoDate,
  validateCustomDateRange,
} from '../utils';

const sampleWorkouts: Workout[] = [
  {
    id: 'w1',
    name: 'Run',
    category: 'cardio',
    durationMinutes: 30,
    caloriesBurned: 300,
    workoutDate: '2026-12-10',
    notes: null,
    createdAt: '2026-12-10T07:00:00.000Z',
  },
  {
    id: 'w2',
    name: 'Lift',
    category: 'strength',
    durationMinutes: 45,
    caloriesBurned: 250.5,
    workoutDate: '2026-12-20',
    notes: null,
    createdAt: '2026-12-20T08:00:00.000Z',
  },
  {
    id: 'w3',
    name: 'Intervals',
    category: 'hiit',
    durationMinutes: 25,
    caloriesBurned: 299.5,
    workoutDate: '2026-12-23',
    notes: null,
    createdAt: '2026-12-23T06:00:00.000Z',
  },
  {
    id: 'w4',
    name: 'Stretch',
    category: 'flexibility',
    durationMinutes: 20,
    caloriesBurned: 60,
    workoutDate: '2026-12-23',
    notes: null,
    createdAt: '2026-12-23T19:00:00.000Z',
  },
];

const sampleActivities: DailyActivity[] = [
  {
    id: 'a1',
    activityDate: '2026-12-12',
    steps: 6000,
    distanceKm: 4.5,
    caloriesBurned: 240,
    activeMinutes: 40,
  },
  {
    id: 'a2',
    activityDate: '2026-12-21',
    steps: 8000,
    distanceKm: 6.1,
    caloriesBurned: 320,
    activeMinutes: 50,
  },
  {
    id: 'a3',
    activityDate: '2026-12-23',
    steps: 10000,
    distanceKm: 7.45,
    caloriesBurned: 410,
    activeMinutes: 65,
  },
];

describe('Fitness analytics domain utilities', () => {
  describe('date helpers and rounding', () => {
    it('shifts dates, counts inclusive days, and enumerates ascending calendar dates', () => {
      expect(shiftIsoDate('2026-12-23', -6)).toBe('2026-12-17');
      expect(shiftIsoDate('2024-02-28', 1)).toBe('2024-02-29');
      expect(countInclusiveDays('2026-12-17', '2026-12-23')).toBe(7);
      expect(enumerateIsoDates('2026-12-21', '2026-12-23')).toEqual([
        '2026-12-21',
        '2026-12-22',
        '2026-12-23',
      ]);
      expect(() => shiftIsoDate('2026-02-30', 1)).toThrow();
      expect(() => countInclusiveDays('2026-12-25', '2026-12-20')).toThrow();
    });

    it('rounds finite values accurately and guards non-finite numbers', () => {
      expect(roundTo(1.005, 2)).toBe(1.01);
      expect(roundTo(33.3333, 1)).toBe(33.3);
      expect(roundTo(Number.NaN, 1)).toBe(0);
      expect(roundTo(Number.POSITIVE_INFINITY, 2)).toBe(0);
    });
  });

  describe('empty datasets and aggregations', () => {
    it('handles empty workout and activity datasets safely', () => {
      expect(computeWorkoutAnalytics([], 7)).toEqual({
        totalWorkouts: 0,
        totalDurationMinutes: 0,
        totalRecordedCalories: 0,
        averageDurationMinutes: null,
        activeWorkoutDays: 0,
        workoutsPerWeek: 0,
        workoutsPerDay: 0,
        mostActiveWorkoutDate: null,
      });

      expect(computeDailyActivityAnalytics([], 7)).toEqual({
        recordedDays: 0,
        unrecordedDays: 7,
        totalSteps: 0,
        totalDistanceKm: 0,
        totalRecordedCalories: 0,
        totalActiveMinutes: 0,
        averageDailySteps: null,
        averageDailyDistanceKm: null,
        averageActiveMinutes: null,
        mostActiveDate: null,
        mostActiveSteps: null,
      });
    });

    it('aggregates workout metrics and ignores invalid dates', () => {
      const result = computeWorkoutAnalytics(
        [
          ...sampleWorkouts.slice(1),
          {
            id: 'bad',
            name: 'Invalid',
            category: 'other',
            durationMinutes: 100,
            caloriesBurned: 999,
            workoutDate: '2026-02-30',
            notes: null,
            createdAt: '2026-02-30T00:00:00.000Z',
          },
        ],
        7,
      );

      expect(result.totalWorkouts).toBe(3);
      expect(result.totalDurationMinutes).toBe(90);
      expect(result.totalRecordedCalories).toBe(610);
      expect(result.averageDurationMinutes).toBe(30);
      expect(result.activeWorkoutDays).toBe(2);
      expect(result.workoutsPerWeek).toBe(3);
      expect(result.workoutsPerDay).toBe(0.43);
      // Tie between 2026-12-20 (45 min) and 2026-12-23 (25 + 20 = 45 min) resolves to newer date
      expect(result.mostActiveWorkoutDate).toBe('2026-12-23');
    });

    it('deduplicates duplicate activity dates and averages only over recorded days', () => {
      const duplicated: DailyActivity[] = [
        ...sampleActivities.slice(1),
        {
          id: 'dup',
          activityDate: '2026-12-23',
          steps: 99999,
          distanceKm: 50,
          caloriesBurned: 2000,
          activeMinutes: 300,
        },
        {
          id: 'invalid_date',
          activityDate: 'bad-date',
          steps: 5000,
          distanceKm: 3,
          caloriesBurned: 200,
          activeMinutes: 30,
        },
      ];

      expect(deduplicateActivitiesByDate(duplicated)).toHaveLength(2);

      const analytics = computeDailyActivityAnalytics(duplicated, 7);
      expect(analytics.recordedDays).toBe(2);
      expect(analytics.unrecordedDays).toBe(5);
      expect(analytics.totalSteps).toBe(18000);
      expect(analytics.averageDailySteps).toBe(9000);
      expect(analytics.totalDistanceKm).toBe(13.55);
      expect(analytics.averageDailyDistanceKm).toBe(6.78);
      expect(analytics.totalRecordedCalories).toBe(730);
      expect(analytics.averageActiveMinutes).toBe(57.5);
      expect(analytics.mostActiveDate).toBe('2026-12-23');
      expect(analytics.mostActiveSteps).toBe(10000);
    });
  });

  describe('date range filtering and custom validation', () => {
    it('validates custom ranges and rejects reversed or malformed dates', () => {
      expect(validateCustomDateRange('2026-12-01', '2026-12-23')).toEqual({
        ok: true,
        range: { startDate: '2026-12-01', endDate: '2026-12-23' },
      });
      expect(validateCustomDateRange('', '2026-12-23').ok).toBe(false);
      expect(validateCustomDateRange('2026-02-30', '2026-12-23').ok).toBe(false);
      expect(validateCustomDateRange('2026-12-25', '2026-12-20').ok).toBe(false);
    });

    it('filters strictly within inclusive range boundaries', () => {
      const range = resolvePresetDateRange('7d', '2026-12-23');
      expect(range).toEqual({ startDate: '2026-12-17', endDate: '2026-12-23' });

      expect(filterWorkoutsByRange(sampleWorkouts, range).map((w) => w.id)).toEqual([
        'w2',
        'w3',
        'w4',
      ]);
      expect(filterActivitiesByRange(sampleActivities, range).map((a) => a.id)).toEqual([
        'a2',
        'a3',
      ]);
    });
  });

  describe('previous-period comparisons and charts', () => {
    it('handles zero previous baseline and insufficient data without division by zero', () => {
      expect(computePeriodMetricComparison(5, 0, 0)).toEqual({
        currentValue: 5,
        previousValue: 0,
        absoluteDelta: 5,
        percentageDelta: null,
        status: 'no_previous_baseline',
      });

      expect(computePeriodMetricComparison(null, 5000, 0)).toEqual({
        currentValue: null,
        previousValue: 5000,
        absoluteDelta: null,
        percentageDelta: null,
        status: 'insufficient_data',
      });

      expect(computePeriodMetricComparison(120, 80, 1)).toEqual({
        currentValue: 120,
        previousValue: 80,
        absoluteDelta: 40,
        percentageDelta: 50,
        status: 'available',
      });
    });

    it('compares current period with immediately preceding equal-duration period', () => {
      const currentRange = { startDate: '2026-12-17', endDate: '2026-12-23' };
      expect(resolvePreviousPeriodRange(currentRange)).toEqual({
        startDate: '2026-12-10',
        endDate: '2026-12-16',
      });

      const comparisons = computePeriodComparisons(sampleWorkouts, sampleActivities, currentRange);
      expect(comparisons.workoutCount).toEqual({
        currentValue: 3,
        previousValue: 1,
        absoluteDelta: 2,
        percentageDelta: 200,
        status: 'available',
      });
      expect(comparisons.workoutDurationMinutes).toEqual({
        currentValue: 90,
        previousValue: 30,
        absoluteDelta: 60,
        percentageDelta: 200,
        status: 'available',
      });
      expect(comparisons.averageDailySteps).toEqual({
        currentValue: 9000,
        previousValue: 6000,
        absoluteDelta: 3000,
        percentageDelta: 50,
        status: 'available',
      });
    });

    it('keeps missing days distinct (null) from recorded days in chart series', () => {
      const charts = buildAnalyticsChartsData(sampleWorkouts, sampleActivities, {
        startDate: '2026-12-21',
        endDate: '2026-12-23',
      });

      expect(charts.workoutDurationByDay).toEqual([
        { date: '2026-12-21', label: '12-21', value: null, isMissing: true },
        { date: '2026-12-22', label: '12-22', value: null, isMissing: true },
        { date: '2026-12-23', label: '12-23', value: 45, isMissing: false },
      ]);

      expect(charts.dailyStepsByDay).toEqual([
        { date: '2026-12-21', label: '12-21', value: 8000, isMissing: false },
        { date: '2026-12-22', label: '12-22', value: null, isMissing: true },
        { date: '2026-12-23', label: '12-23', value: 10000, isMissing: false },
      ]);
    });

    it('omits comparisons for all-records snapshots and separates workout vs activity calories', () => {
      const snapshot = buildFitnessAnalyticsSnapshot({
        period: 'all',
        workouts: sampleWorkouts,
        activities: sampleActivities,
      });

      expect(snapshot.range).toEqual({ startDate: '2026-12-10', endDate: '2026-12-23' });
      expect(snapshot.comparisons).toBeNull();
      expect(snapshot.workouts.totalRecordedCalories).toBe(910);
      expect(snapshot.activity.totalRecordedCalories).toBe(970);
    });
  });
});
