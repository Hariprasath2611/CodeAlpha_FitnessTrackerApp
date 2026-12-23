import type { Workout } from '../types';
import {
  computeWorkoutSummary,
  formatCalories,
  formatDuration,
  validateWorkoutFormValues,
  workoutToFormValues,
} from '../utils';

describe('Workout form and summary helpers', () => {
  describe('validateWorkoutFormValues', () => {
    it('parses valid values and normalizes optional notes', () => {
      const result = validateWorkoutFormValues({
        name: '  Interval Run  ',
        category: 'hiit',
        durationMinutes: '35.5',
        caloriesBurned: '410',
        workoutDate: '2026-12-23',
        notes: '   ',
      });

      expect(result).toEqual({
        ok: true,
        data: {
          name: 'Interval Run',
          category: 'hiit',
          durationMinutes: 35.5,
          caloriesBurned: 410,
          workoutDate: '2026-12-23',
          notes: null,
        },
      });
    });

    it('reports field-level errors for missing and invalid values', () => {
      const result = validateWorkoutFormValues({
        name: '   ',
        category: 'cardio',
        durationMinutes: '0',
        caloriesBurned: '-20',
        workoutDate: '2026-02-30',
        notes: '',
      });

      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.errors.name).toBeDefined();
        expect(result.errors.durationMinutes).toBeDefined();
        expect(result.errors.caloriesBurned).toBeDefined();
      }
    });

    it('rejects non-numeric duration and calories', () => {
      const result = validateWorkoutFormValues({
        name: 'Walk',
        category: 'walking',
        durationMinutes: 'abc',
        caloriesBurned: 'xyz',
        workoutDate: '2026-12-23',
        notes: '',
      });

      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.errors.durationMinutes).toBeDefined();
        expect(result.errors.caloriesBurned).toBeDefined();
      }
    });

    it('rejects invalid calendar dates after numeric checks pass', () => {
      const result = validateWorkoutFormValues({
        name: 'Swim',
        category: 'cardio',
        durationMinutes: '30',
        caloriesBurned: '280',
        workoutDate: '2026-02-30',
        notes: '',
      });

      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.errors.workoutDate).toBeDefined();
      }
    });

    it('maps a Workout record back to editable form values', () => {
      const workout: Workout = {
        id: 'wrk_1',
        name: 'Cycling',
        category: 'cycling',
        durationMinutes: 45,
        caloriesBurned: 380,
        workoutDate: '2026-12-23',
        notes: 'Flat route',
        createdAt: '2026-12-23T06:00:00.000Z',
      };

      expect(workoutToFormValues(workout)).toEqual({
        name: 'Cycling',
        category: 'cycling',
        durationMinutes: '45',
        caloriesBurned: '380',
        workoutDate: '2026-12-23',
        notes: 'Flat route',
      });
    });
  });

  describe('computeWorkoutSummary and formatters', () => {
    it('returns zeroes and null recent workout when list is empty', () => {
      expect(computeWorkoutSummary([])).toEqual({
        totalWorkouts: 0,
        totalDurationMinutes: 0,
        totalCaloriesBurned: 0,
        mostRecentWorkout: null,
      });
    });

    it('aggregates duration, calories, and selects the latest workout', () => {
      const workouts: Workout[] = [
        {
          id: 'w1',
          name: 'Morning Walk',
          category: 'walking',
          durationMinutes: 20,
          caloriesBurned: 95,
          workoutDate: '2026-12-21',
          notes: null,
          createdAt: '2026-12-21T07:00:00.000Z',
        },
        {
          id: 'w2',
          name: 'Afternoon Run',
          category: 'cardio',
          durationMinutes: 35.5,
          caloriesBurned: 340.5,
          workoutDate: '2026-12-23',
          notes: null,
          createdAt: '2026-12-23T15:00:00.000Z',
        },
        {
          id: 'w3',
          name: 'Evening Stretch',
          category: 'flexibility',
          durationMinutes: 15,
          caloriesBurned: 40,
          workoutDate: '2026-12-23',
          notes: null,
          createdAt: '2026-12-23T19:00:00.000Z',
        },
      ];

      const summary = computeWorkoutSummary(workouts);
      expect(summary.totalWorkouts).toBe(3);
      expect(summary.totalDurationMinutes).toBe(70.5);
      expect(summary.totalCaloriesBurned).toBe(475.5);
      expect(summary.mostRecentWorkout?.id).toBe('w3');
      expect(formatDuration(30)).toBe('30 min');
      expect(formatDuration(35.5)).toBe('35.5 min');
      expect(formatCalories(250)).toBe('250 kcal');
      expect(formatCalories(250.25)).toBe('250.3 kcal');
    });
  });
});
