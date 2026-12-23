import type { DailyActivity, DailyActivityRow } from '../types/activity';
import { isValidIsoDate } from '../utils/date';
import { DatabaseError } from '../utils/errors';

/**
 * Maps a raw SQLite daily activity row into a validated, immutable DailyActivity model.
 * Throws DatabaseError(DATA_CORRUPTION) instead of using unsafe type casts.
 */
export function mapDailyActivityRow(row: DailyActivityRow): DailyActivity {
  if (typeof row.id !== 'string' || row.id.trim().length === 0) {
    throw new DatabaseError('DATA_CORRUPTION', 'Daily activity row contains an invalid id.');
  }
  if (typeof row.activity_date !== 'string' || !isValidIsoDate(row.activity_date)) {
    throw new DatabaseError(
      'DATA_CORRUPTION',
      `Daily activity "${row.id}" contains an invalid activity_date value.`,
    );
  }
  if (typeof row.steps !== 'number' || !Number.isInteger(row.steps) || row.steps < 0) {
    throw new DatabaseError(
      'DATA_CORRUPTION',
      `Daily activity "${row.id}" contains an invalid steps value.`,
    );
  }
  if (typeof row.distance_km !== 'number' || !Number.isFinite(row.distance_km) || row.distance_km < 0) {
    throw new DatabaseError(
      'DATA_CORRUPTION',
      `Daily activity "${row.id}" contains an invalid distance_km value.`,
    );
  }
  if (typeof row.calories_burned !== 'number' || !Number.isFinite(row.calories_burned) || row.calories_burned < 0) {
    throw new DatabaseError(
      'DATA_CORRUPTION',
      `Daily activity "${row.id}" contains an invalid calories_burned value.`,
    );
  }
  if (typeof row.active_minutes !== 'number' || !Number.isInteger(row.active_minutes) || row.active_minutes < 0) {
    throw new DatabaseError(
      'DATA_CORRUPTION',
      `Daily activity "${row.id}" contains an invalid active_minutes value.`,
    );
  }

  return {
    id: row.id,
    activityDate: row.activity_date,
    steps: row.steps,
    distanceKm: row.distance_km,
    caloriesBurned: row.calories_burned,
    activeMinutes: row.active_minutes,
  };
}
