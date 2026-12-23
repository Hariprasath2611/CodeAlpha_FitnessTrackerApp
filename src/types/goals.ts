export interface FitnessGoals {
  readonly id: string;
  readonly dailySteps: number;
  readonly dailyActiveMinutes: number;
  readonly weeklyWorkouts: number;
  readonly updatedAt: string;
}

export interface UpdateFitnessGoalsInput {
  readonly dailySteps: number;
  readonly dailyActiveMinutes: number;
  readonly weeklyWorkouts: number;
}

export interface FitnessGoalsRow {
  readonly id: string;
  readonly daily_steps: number;
  readonly daily_active_minutes: number;
  readonly weekly_workouts: number;
  readonly updated_at: string;
}

export interface GoalsLoadResult {
  readonly goals: FitnessGoals;
  readonly isDefault: boolean;
}

export type GoalProgressStatus = 'no_data' | 'in_progress' | 'completed' | 'exceeded';

export interface GoalProgressMetric {
  readonly target: number;
  /** Null explicitly indicates no activity record was logged for today. */
  readonly actual: number | null;
  readonly remaining: number;
  readonly exceededBy: number;
  /** Non-negative finite percentage; may exceed 100 when goal is surpassed. */
  readonly percentCompleted: number;
  readonly reached: boolean;
  readonly status: GoalProgressStatus;
}

export interface FitnessGoalsProgressSummary {
  readonly date: string;
  readonly dailySteps: GoalProgressMetric;
  readonly dailyActiveMinutes: GoalProgressMetric;
  readonly weeklyWorkouts: GoalProgressMetric;
  readonly hasTodayActivityRecord: boolean;
}
