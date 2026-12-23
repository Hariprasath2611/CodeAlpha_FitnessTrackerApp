import {
  formatLocalIsoDate,
  isValidIsoDate,
  validateCreateDailyActivityInput,
  validateCreateWorkoutInput,
  validateDateRange,
  validateUpdateDailyActivityInput,
  validateUpdateWorkoutInput,
  validateWorkoutQueryOptions,
  ValidationError,
} from '../utils';

describe('Date and input validation utilities', () => {
  describe('isValidIsoDate', () => {
    it('accepts real YYYY-MM-DD calendar dates including leap days', () => {
      expect(isValidIsoDate('2026-12-23')).toBe(true);
      expect(isValidIsoDate('2024-02-29')).toBe(true);
    });

    it('rejects malformed or nonexistent dates', () => {
      expect(isValidIsoDate('23-12-2026')).toBe(false);
      expect(isValidIsoDate('2026-02-29')).toBe(false);
      expect(isValidIsoDate('2026-13-01')).toBe(false);
      expect(isValidIsoDate('2026-04-31')).toBe(false);
    });

    it('formats local dates consistently as YYYY-MM-DD', () => {
      expect(formatLocalIsoDate(new Date(2026, 0, 5))).toBe('2026-01-05');
    });
  });

  describe('workout validation', () => {
    it('normalizes whitespace and empty notes', () => {
      const normalized = validateCreateWorkoutInput({
        name: '  Evening Walk  ',
        category: 'walking',
        durationMinutes: 25,
        caloriesBurned: 120,
        workoutDate: '2026-12-23',
        notes: '   ',
      });

      expect(normalized.name).toBe('Evening Walk');
      expect(normalized.notes).toBeNull();
    });

    it('rejects empty update objects', () => {
      expect(() => validateUpdateWorkoutInput({})).toThrow(ValidationError);
    });

    it('rejects invalid query pagination and reversed ranges', () => {
      expect(() =>
        validateWorkoutQueryOptions({
          startDate: '2026-12-30',
          endDate: '2026-12-20',
          limit: 0,
          offset: -1,
        }),
      ).toThrow(ValidationError);
    });
  });

  describe('daily activity validation', () => {
    it('accepts zero values for valid rest days', () => {
      const normalized = validateCreateDailyActivityInput({
        activityDate: '2026-12-23',
        steps: 0,
        distanceKm: 0,
        caloriesBurned: 0,
        activeMinutes: 0,
      });

      expect(normalized.steps).toBe(0);
      expect(normalized.distanceKm).toBe(0);
    });

    it('rejects fractional steps, negative metrics, and empty updates', () => {
      expect(() =>
        validateCreateDailyActivityInput({
          activityDate: '2026-12-23',
          steps: 12.3,
          distanceKm: -0.5,
          caloriesBurned: NaN,
          activeMinutes: -1,
        }),
      ).toThrow(ValidationError);

      expect(() => validateUpdateDailyActivityInput({})).toThrow(ValidationError);
    });

    it('validates ordered date ranges', () => {
      expect(
        validateDateRange({ startDate: '2026-12-01', endDate: '2026-12-23' }),
      ).toEqual({
        startDate: '2026-12-01',
        endDate: '2026-12-23',
      });

      expect(() =>
        validateDateRange({ startDate: '2026-12-25', endDate: '2026-12-23' }),
      ).toThrow(ValidationError);
    });
  });
});
