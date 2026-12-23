import { GOAL_LIMITS } from '../constants';
import {
  validateFitnessGoalsInput,
  validateGoalFormValues,
  ValidationError,
} from '../utils';

describe('Fitness goal validation', () => {
  it('accepts valid positive integer goals within limits', () => {
    expect(
      validateGoalFormValues({
        dailySteps: '10000',
        dailyActiveMinutes: '45',
        weeklyWorkouts: '5',
      }),
    ).toEqual({
      ok: true,
      data: {
        dailySteps: 10000,
        dailyActiveMinutes: 45,
        weeklyWorkouts: 5,
      },
    });
  });

  it('rejects zero and negative values', () => {
    const result = validateGoalFormValues({
      dailySteps: '0',
      dailyActiveMinutes: '-15',
      weeklyWorkouts: '0',
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.dailySteps).toBeDefined();
      expect(result.errors.dailyActiveMinutes).toBeDefined();
      expect(result.errors.weeklyWorkouts).toBeDefined();
    }
  });

  it('rejects decimals, NaN, Infinity, empty, and malformed strings', () => {
    const result = validateGoalFormValues({
      dailySteps: '8000.5',
      dailyActiveMinutes: 'Infinity',
      weeklyWorkouts: 'NaN',
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.dailySteps).toBeDefined();
      expect(result.errors.dailyActiveMinutes).toBeDefined();
      expect(result.errors.weeklyWorkouts).toBeDefined();
    }

    const malformed = validateGoalFormValues({
      dailySteps: '',
      dailyActiveMinutes: '30m',
      weeklyWorkouts: '4x',
    });
    expect(malformed.ok).toBe(false);
  });

  it('rejects values exceeding configured maximum limits', () => {
    const result = validateGoalFormValues({
      dailySteps: String(GOAL_LIMITS.dailySteps.max + 1),
      dailyActiveMinutes: String(GOAL_LIMITS.dailyActiveMinutes.max + 1),
      weeklyWorkouts: String(GOAL_LIMITS.weeklyWorkouts.max + 1),
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.dailySteps).toBeDefined();
      expect(result.errors.dailyActiveMinutes).toBeDefined();
      expect(result.errors.weeklyWorkouts).toBeDefined();
    }

    expect(() =>
      validateFitnessGoalsInput({
        dailySteps: Number.NaN,
        dailyActiveMinutes: Number.POSITIVE_INFINITY,
        weeklyWorkouts: 0,
      }),
    ).toThrow(ValidationError);
  });
});
