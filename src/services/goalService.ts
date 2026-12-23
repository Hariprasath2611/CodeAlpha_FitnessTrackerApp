import { DEFAULT_FITNESS_GOALS, GOAL_ROW_ID } from '../constants/goals';
import { GoalRepository } from '../database/repositories/goalRepository';
import type { FitnessGoals, GoalsLoadResult, UpdateFitnessGoalsInput } from '../types/goals';
import { getCurrentIsoTimestamp } from '../utils/date';

export class GoalService {
  private readonly repository: GoalRepository;

  constructor(repository: GoalRepository) {
    this.repository = repository;
  }

  /**
   * Returns persisted fitness goals, or sensible editable defaults if none are stored yet.
   * Never writes defaults implicitly without user confirmation.
   */
  async getGoals(): Promise<GoalsLoadResult> {
    const stored = await this.repository.get();
    if (stored) {
      return { goals: stored, isDefault: false };
    }

    return {
      goals: {
        id: GOAL_ROW_ID,
        dailySteps: DEFAULT_FITNESS_GOALS.dailySteps,
        dailyActiveMinutes: DEFAULT_FITNESS_GOALS.dailyActiveMinutes,
        weeklyWorkouts: DEFAULT_FITNESS_GOALS.weeklyWorkouts,
        updatedAt: getCurrentIsoTimestamp(),
      },
      isDefault: true,
    };
  }

  saveGoals(input: UpdateFitnessGoalsInput): Promise<FitnessGoals> {
    return this.repository.save(input);
  }
}
