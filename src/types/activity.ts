export interface DailyActivity {
  readonly id: string;
  readonly activityDate: string;
  readonly steps: number;
  readonly distanceKm: number;
  readonly caloriesBurned: number;
  readonly activeMinutes: number;
}

export interface CreateDailyActivityInput {
  readonly id?: string;
  readonly activityDate: string;
  readonly steps: number;
  readonly distanceKm: number;
  readonly caloriesBurned: number;
  readonly activeMinutes: number;
}

export interface UpdateDailyActivityInput {
  readonly activityDate?: string;
  readonly steps?: number;
  readonly distanceKm?: number;
  readonly caloriesBurned?: number;
  readonly activeMinutes?: number;
}

export interface DailyActivityRow {
  readonly id: string;
  readonly activity_date: string;
  readonly steps: number;
  readonly distance_km: number;
  readonly calories_burned: number;
  readonly active_minutes: number;
}

export interface ActivityDateRange {
  readonly startDate: string;
  readonly endDate: string;
}
