import type { DailyActivity } from '../types';
import {
  activityToFormValues,
  computeActivityTotals,
  formatActiveMinutes,
  formatDistanceKm,
  formatSteps,
  getActivityForDate,
  validateDailyActivityFormValues,
} from '../utils';

describe('Daily activity form validation and summary utilities', () => {
  describe('validateDailyActivityFormValues', () => {
    it('parses valid integer and decimal inputs including zero rest-day values', () => {
      expect(
        validateDailyActivityFormValues({
          activityDate: '2026-12-23',
          steps: '8500',
          distanceKm: '6.25',
          caloriesBurned: '340.5',
          activeMinutes: '52',
        }),
      ).toEqual({
        ok: true,
        data: {
          activityDate: '2026-12-23',
          steps: 8500,
          distanceKm: 6.25,
          caloriesBurned: 340.5,
          activeMinutes: 52,
        },
      });

      expect(
        validateDailyActivityFormValues({
          activityDate: '2026-12-23',
          steps: '0',
          distanceKm: '0',
          caloriesBurned: '0',
          activeMinutes: '0',
        }),
      ).toEqual({
        ok: true,
        data: {
          activityDate: '2026-12-23',
          steps: 0,
          distanceKm: 0,
          caloriesBurned: 0,
          activeMinutes: 0,
        },
      });
    });

    it('rejects empty inputs with field-level messages', () => {
      const result = validateDailyActivityFormValues({
        activityDate: '   ',
        steps: '',
        distanceKm: '',
        caloriesBurned: '',
        activeMinutes: '',
      });

      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.errors.activityDate).toBeDefined();
        expect(result.errors.steps).toBeDefined();
        expect(result.errors.distanceKm).toBeDefined();
        expect(result.errors.caloriesBurned).toBeDefined();
        expect(result.errors.activeMinutes).toBeDefined();
      }
    });

    it('rejects negative steps, distance, calories, and active minutes', () => {
      const result = validateDailyActivityFormValues({
        activityDate: '2026-12-23',
        steps: '-100',
        distanceKm: '-1.5',
        caloriesBurned: '-50',
        activeMinutes: '-10',
      });

      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.errors.steps).toBeDefined();
        expect(result.errors.distanceKm).toBeDefined();
        expect(result.errors.caloriesBurned).toBeDefined();
        expect(result.errors.activeMinutes).toBeDefined();
      }
    });

    it('rejects decimal integers, NaN, Infinity, and malformed numeric strings', () => {
      const result = validateDailyActivityFormValues({
        activityDate: '2026-12-23',
        steps: '1200.5',
        distanceKm: 'Infinity',
        caloriesBurned: 'NaN',
        activeMinutes: '30min',
      });

      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.errors.steps).toBeDefined();
        expect(result.errors.distanceKm).toBeDefined();
        expect(result.errors.caloriesBurned).toBeDefined();
        expect(result.errors.activeMinutes).toBeDefined();
      }

      const trailingChars = validateDailyActivityFormValues({
        activityDate: '2026-12-23',
        steps: '12abc',
        distanceKm: '-Infinity',
        caloriesBurned: '1e5',
        activeMinutes: '1.2',
      });

      expect(trailingChars.ok).toBe(false);
      if (!trailingChars.ok) {
        expect(trailingChars.errors.steps).toBeDefined();
        expect(trailingChars.errors.distanceKm).toBeDefined();
        expect(trailingChars.errors.caloriesBurned).toBeDefined();
        expect(trailingChars.errors.activeMinutes).toBeDefined();
      }
    });

    it('rejects invalid calendar dates', () => {
      const result = validateDailyActivityFormValues({
        activityDate: '2026-02-30',
        steps: '5000',
        distanceKm: '3.8',
        caloriesBurned: '220',
        activeMinutes: '35',
      });

      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.errors.activityDate).toBeDefined();
      }
    });

    it('converts a DailyActivity record back into editable form strings', () => {
      const record: DailyActivity = {
        id: 'act_1',
        activityDate: '2026-12-23',
        steps: 7200,
        distanceKm: 5.4,
        caloriesBurned: 310,
        activeMinutes: 48,
      };

      expect(activityToFormValues(record)).toEqual({
        activityDate: '2026-12-23',
        steps: '7200',
        distanceKm: '5.4',
        caloriesBurned: '310',
        activeMinutes: '48',
      });
    });
  });

  describe('summary and formatting helpers', () => {
    it('finds activity for exact date or returns null when absent', () => {
      const records: DailyActivity[] = [
        {
          id: 'a1',
          activityDate: '2026-12-22',
          steps: 6400,
          distanceKm: 4.8,
          caloriesBurned: 270,
          activeMinutes: 40,
        },
      ];

      expect(getActivityForDate(records, '2026-12-22')?.id).toBe('a1');
      expect(getActivityForDate(records, '2026-12-23')).toBeNull();
    });

    it('computes totals and formats values cleanly', () => {
      const totals = computeActivityTotals([
        {
          id: 'a1',
          activityDate: '2026-12-22',
          steps: 6000,
          distanceKm: 4.5,
          caloriesBurned: 250,
          activeMinutes: 35,
        },
        {
          id: 'a2',
          activityDate: '2026-12-23',
          steps: 8500,
          distanceKm: 6.25,
          caloriesBurned: 350,
          activeMinutes: 50,
        },
      ]);

      expect(totals).toEqual({
        recordCount: 2,
        totalSteps: 14500,
        totalDistanceKm: 10.75,
        totalCaloriesBurned: 600,
        totalActiveMinutes: 85,
      });

      expect(formatSteps(14500)).toBe('14,500');
      expect(formatDistanceKm(5)).toBe('5 km');
      expect(formatDistanceKm(6.2)).toBe('6.2 km');
      expect(formatDistanceKm(6.25)).toBe('6.25 km');
      expect(formatActiveMinutes(45)).toBe('45 min');
    });
  });
});
