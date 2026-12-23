export const GOAL_ROW_ID = 'default';

export const DEFAULT_FITNESS_GOALS = {
  dailySteps: 8000,
  dailyActiveMinutes: 30,
  weeklyWorkouts: 4,
} as const;

export const GOAL_LIMITS = {
  dailySteps: { min: 1, max: 100000 },
  dailyActiveMinutes: { min: 1, max: 1440 },
  weeklyWorkouts: { min: 1, max: 35 },
} as const;
