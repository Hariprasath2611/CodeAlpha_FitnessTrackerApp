import { GOAL_ROW_ID } from '../../constants/goals';
import { mapFitnessGoalsRow } from '../../models/goals';
import type { SqlDatabaseClient } from '../../types/database';
import type {
  FitnessGoals,
  FitnessGoalsRow,
  UpdateFitnessGoalsInput,
} from '../../types/goals';
import { getCurrentIsoTimestamp } from '../../utils/date';
import { DatabaseError, getErrorMessage } from '../../utils/errors';
import { validateFitnessGoalsInput } from '../../utils/goalValidation';
import { SCHEMA_TABLES } from '../schema';

const GOAL_COLUMNS = 'id, daily_steps, daily_active_minutes, weekly_workouts, updated_at';

export class GoalRepository {
  private readonly db: SqlDatabaseClient;

  constructor(db: SqlDatabaseClient) {
    this.db = db;
  }

  async get(): Promise<FitnessGoals | null> {
    try {
      const row = await this.db.getFirstAsync<FitnessGoalsRow>(
        `SELECT ${GOAL_COLUMNS} FROM ${SCHEMA_TABLES.fitnessGoals} WHERE id = ?`,
        GOAL_ROW_ID,
      );
      return row ? mapFitnessGoalsRow(row) : null;
    } catch (error) {
      if (error instanceof DatabaseError) {
        throw error;
      }
      throw new DatabaseError(
        'QUERY_FAILED',
        `Failed to load fitness goals: ${getErrorMessage(error)}`,
        error,
      );
    }
  }

  async save(input: UpdateFitnessGoalsInput): Promise<FitnessGoals> {
    const validated = validateFitnessGoalsInput(input);
    const updatedAt = getCurrentIsoTimestamp();

    try {
      await this.db.runAsync(
        `INSERT INTO ${SCHEMA_TABLES.fitnessGoals} (${GOAL_COLUMNS})
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           daily_steps = excluded.daily_steps,
           daily_active_minutes = excluded.daily_active_minutes,
           weekly_workouts = excluded.weekly_workouts,
           updated_at = excluded.updated_at`,
        GOAL_ROW_ID,
        validated.dailySteps,
        validated.dailyActiveMinutes,
        validated.weeklyWorkouts,
        updatedAt,
      );

      return {
        id: GOAL_ROW_ID,
        dailySteps: validated.dailySteps,
        dailyActiveMinutes: validated.dailyActiveMinutes,
        weeklyWorkouts: validated.weeklyWorkouts,
        updatedAt,
      };
    } catch (error) {
      throw new DatabaseError(
        'QUERY_FAILED',
        `Failed to save fitness goals: ${getErrorMessage(error)}`,
        error,
      );
    }
  }
}
