import type { DailyActivity } from '../types/activity';
import { formatLocalIsoDate } from './date';

export interface ActivityTotals {
  readonly recordCount: number;
  readonly totalSteps: number;
  readonly totalDistanceKm: number;
  readonly totalCaloriesBurned: number;
  readonly totalActiveMinutes: number;
}

/**
 * Returns the persisted DailyActivity record matching the specified date (defaults to today),
 * or null when no record exists. Never fabricates placeholder activity values.
 */
export function getActivityForDate(
  activities: readonly DailyActivity[],
  targetDate: string = formatLocalIsoDate(),
): DailyActivity | null {
  return activities.find((item) => item.activityDate === targetDate) ?? null;
}

export function computeActivityTotals(activities: readonly DailyActivity[]): ActivityTotals {
  let totalSteps = 0;
  let totalDistanceKm = 0;
  let totalCaloriesBurned = 0;
  let totalActiveMinutes = 0;

  for (const item of activities) {
    totalSteps += item.steps;
    totalDistanceKm += item.distanceKm;
    totalCaloriesBurned += item.caloriesBurned;
    totalActiveMinutes += item.activeMinutes;
  }

  return {
    recordCount: activities.length,
    totalSteps,
    totalDistanceKm,
    totalCaloriesBurned,
    totalActiveMinutes,
  };
}

export function formatSteps(steps: number): string {
  return steps.toLocaleString('en-US');
}

export function formatDistanceKm(distanceKm: number): string {
  if (Number.isInteger(distanceKm)) {
    return `${distanceKm} km`;
  }
  return `${distanceKm.toFixed(2).replace(/\.?0+$/, '')} km`;
}

export function formatActiveMinutes(minutes: number): string {
  return `${minutes} min`;
}
