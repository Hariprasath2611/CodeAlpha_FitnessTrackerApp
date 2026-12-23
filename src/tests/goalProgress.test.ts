import type { DailyActivity, FitnessGoals, Workout } from '../types';
import { computeFitnessGoalsProgress, computeGoalMetricProgress } from '../utils';

const sampleGoals: FitnessGoals = {
  id: 'default',
  dailySteps: 8000,
  dailyActiveMinutes: 30,
  weeklyWorkouts: 4,
  updatedAt: '2026-12-23T06:00:00.000Z',
};

describe('Fitness goal progress calculations', () => {
  it('treats missing daily records as no_data rather than zero', () => {
    expect(computeGoalMetricProgress(8000, null)).toEqual({
      target: 8000,
      actual: null,
      remaining: 8000,
      exceededBy: 0,
      percentCompleted: 0,
      reached: false,
      status: 'no_data',
    });
  });

  it('calculates partial, completed, and exceeded progress accurately', () => {
    expect(computeGoalMetricProgress(8000, 4000)).toEqual({
      target: 8000,
      actual: 4000,
      remaining: 4000,
      exceededBy: 0,
      percentCompleted: 50,
      reached: false,
      status: 'in_progress',
    });

    expect(computeGoalMetricProgress(30, 30)).toEqual({
      target: 30,
      actual: 30,
      remaining: 0,
      exceededBy: 0,
      percentCompleted: 100,
      reached: true,
      status: 'completed',
    });

    expect(computeGoalMetricProgress(4, 6)).toEqual({
      target: 4,
      actual: 6,
      remaining: 0,
      exceededBy: 2,
      percentCompleted: 150,
      reached: true,
      status: 'exceeded',
    });
  });

  it('rejects invalid non-positive or non-finite targets', () => {
    expect(() => computeGoalMetricProgress(0, 10)).toThrow();
    expect(() => computeGoalMetricProgress(-5, 10)).toThrow();
    expect(() => computeGoalMetricProgress(Number.NaN, 10)).toThrow();
  });

  it('computes combined goals progress with weekly workout window and missing today activity', () => {
    const workouts: Workout[] = [
      {
        id: 'w1',
        name: 'Run',
        category: 'cardio',
        durationMinutes: 30,
        caloriesBurned: 290,
        workoutDate: '2026-12-20',
        notes: null,
        createdAt: '2026-12-20T07:00:00.000Z',
      },
      {
        id: 'w2',
        name: 'Lift',
        category: 'strength',
        durationMinutes: 45,
        caloriesBurned: 310,
        workoutDate: '2026-12-23',
        notes: null,
        createdAt: '2026-12-23T08:00:00.000Z',
      },
      {
        id: 'w_old',
        name: 'Outside 7D',
        category: 'walking',
        durationMinutes: 20,
        caloriesBurned: 90,
        workoutDate: '2026-12-10',
        notes: null,
        createdAt: '2026-12-10T08:00:00.000Z',
      },
    ];

    const noToday = computeFitnessGoalsProgress({
      goals: sampleGoals,
      workouts,
      activities: [],
      referenceDate: '2026-12-23',
    });

    expect(noToday.hasTodayActivityRecord).toBe(false);
    expect(noToday.dailySteps.status).toBe('no_data');
    expect(noToday.dailyActiveMinutes.status).toBe('no_data');
    expect(noToday.weeklyWorkouts.actual).toBe(2);
    expect(noToday.weeklyWorkouts.percentCompleted).toBe(50);

    const activities: DailyActivity[] = [
      {
        id: 'a1',
        activityDate: '2026-12-23',
        steps: 9600,
        distanceKm: 7.2,
        caloriesBurned: 400,
        activeMinutes: 30,
      },
    ];

    const withToday = computeFitnessGoalsProgress({
      goals: sampleGoals,
      workouts,
      activities,
      referenceDate: '2026-12-23',
    });

    expect(withToday.hasTodayActivityRecord).toBe(true);
    expect(withToday.dailySteps.status).toBe('exceeded');
    expect(withToday.dailySteps.percentCompleted).toBe(120);
    expect(withToday.dailySteps.exceededBy).toBe(1600);
    expect(withToday.dailyActiveMinutes.status).toBe('completed');
  });
});
