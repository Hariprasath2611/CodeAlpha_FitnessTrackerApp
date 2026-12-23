import { mapDailyActivityRow } from '../../models/activity';
import type {
  ActivityDateRange,
  CreateDailyActivityInput,
  DailyActivity,
  DailyActivityRow,
  UpdateDailyActivityInput,
} from '../../types/activity';
import type { SqlBindValue, SqlDatabaseClient } from '../../types/database';
import {
  DatabaseError,
  getErrorMessage,
  isUniqueConstraintError,
  NotFoundError,
} from '../../utils/errors';
import { generateId } from '../../utils/id';
import {
  validateCreateDailyActivityInput,
  validateDateRange,
  validateIdentifier,
  validateIsoDateField,
  validateUpdateDailyActivityInput,
} from '../../utils/validation';
import { SCHEMA_TABLES } from '../schema';

const ACTIVITY_COLUMNS =
  'id, activity_date, steps, distance_km, calories_burned, active_minutes';

export class DailyActivityRepository {
  private readonly db: SqlDatabaseClient;

  constructor(db: SqlDatabaseClient) {
    this.db = db;
  }

  async create(input: CreateDailyActivityInput): Promise<DailyActivity> {
    const validated = validateCreateDailyActivityInput(input);
    const id = validated.id ?? generateId('act');

    try {
      await this.db.runAsync(
        `INSERT INTO ${SCHEMA_TABLES.dailyActivities} (${ACTIVITY_COLUMNS})
         VALUES (?, ?, ?, ?, ?, ?)`,
        id,
        validated.activityDate,
        validated.steps,
        validated.distanceKm,
        validated.caloriesBurned,
        validated.activeMinutes,
      );

      return {
        id,
        activityDate: validated.activityDate,
        steps: validated.steps,
        distanceKm: validated.distanceKm,
        caloriesBurned: validated.caloriesBurned,
        activeMinutes: validated.activeMinutes,
      };
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new DatabaseError(
          'CONSTRAINT_VIOLATION',
          `A daily activity record already exists for date "${validated.activityDate}" or id "${id}".`,
          error,
        );
      }
      throw new DatabaseError(
        'QUERY_FAILED',
        `Failed to create daily activity record: ${getErrorMessage(error)}`,
        error,
      );
    }
  }

  async findById(id: string): Promise<DailyActivity | null> {
    const validatedId = validateIdentifier(id, 'activityId');

    try {
      const row = await this.db.getFirstAsync<DailyActivityRow>(
        `SELECT ${ACTIVITY_COLUMNS} FROM ${SCHEMA_TABLES.dailyActivities} WHERE id = ?`,
        validatedId,
      );
      return row ? mapDailyActivityRow(row) : null;
    } catch (error) {
      if (error instanceof DatabaseError) {
        throw error;
      }
      throw new DatabaseError(
        'QUERY_FAILED',
        `Failed to fetch daily activity "${validatedId}": ${getErrorMessage(error)}`,
        error,
      );
    }
  }

  async findByDate(activityDate: string): Promise<DailyActivity | null> {
    const validatedDate = validateIsoDateField(activityDate, 'activityDate');

    try {
      const row = await this.db.getFirstAsync<DailyActivityRow>(
        `SELECT ${ACTIVITY_COLUMNS} FROM ${SCHEMA_TABLES.dailyActivities} WHERE activity_date = ?`,
        validatedDate,
      );
      return row ? mapDailyActivityRow(row) : null;
    } catch (error) {
      if (error instanceof DatabaseError) {
        throw error;
      }
      throw new DatabaseError(
        'QUERY_FAILED',
        `Failed to fetch daily activity for "${validatedDate}": ${getErrorMessage(error)}`,
        error,
      );
    }
  }

  async findByDateRange(range: ActivityDateRange): Promise<DailyActivity[]> {
    const validated = validateDateRange(range);

    try {
      const rows = await this.db.getAllAsync<DailyActivityRow>(
        `SELECT ${ACTIVITY_COLUMNS}
         FROM ${SCHEMA_TABLES.dailyActivities}
         WHERE activity_date >= ? AND activity_date <= ?
         ORDER BY activity_date DESC`,
        validated.startDate,
        validated.endDate,
      );
      return rows.map(mapDailyActivityRow);
    } catch (error) {
      if (error instanceof DatabaseError) {
        throw error;
      }
      throw new DatabaseError(
        'QUERY_FAILED',
        `Failed to fetch daily activities in range: ${getErrorMessage(error)}`,
        error,
      );
    }
  }

  async findAll(): Promise<DailyActivity[]> {
    try {
      const rows = await this.db.getAllAsync<DailyActivityRow>(
        `SELECT ${ACTIVITY_COLUMNS} FROM ${SCHEMA_TABLES.dailyActivities} ORDER BY activity_date DESC`,
      );
      return rows.map(mapDailyActivityRow);
    } catch (error) {
      if (error instanceof DatabaseError) {
        throw error;
      }
      throw new DatabaseError(
        'QUERY_FAILED',
        `Failed to fetch daily activities: ${getErrorMessage(error)}`,
        error,
      );
    }
  }

  async update(id: string, input: UpdateDailyActivityInput): Promise<DailyActivity> {
    const validatedId = validateIdentifier(id, 'activityId');
    const validated = validateUpdateDailyActivityInput(input);

    const assignments: string[] = [];
    const params: SqlBindValue[] = [];

    if (validated.activityDate !== undefined) {
      assignments.push('activity_date = ?');
      params.push(validated.activityDate);
    }
    if (validated.steps !== undefined) {
      assignments.push('steps = ?');
      params.push(validated.steps);
    }
    if (validated.distanceKm !== undefined) {
      assignments.push('distance_km = ?');
      params.push(validated.distanceKm);
    }
    if (validated.caloriesBurned !== undefined) {
      assignments.push('calories_burned = ?');
      params.push(validated.caloriesBurned);
    }
    if (validated.activeMinutes !== undefined) {
      assignments.push('active_minutes = ?');
      params.push(validated.activeMinutes);
    }

    params.push(validatedId);

    try {
      const result = await this.db.runAsync(
        `UPDATE ${SCHEMA_TABLES.dailyActivities} SET ${assignments.join(', ')} WHERE id = ?`,
        ...params,
      );

      if (result.changes === 0) {
        throw new NotFoundError('DailyActivity', validatedId);
      }

      const updated = await this.findById(validatedId);
      if (!updated) {
        throw new NotFoundError('DailyActivity', validatedId);
      }
      return updated;
    } catch (error) {
      if (error instanceof DatabaseError) {
        throw error;
      }
      if (isUniqueConstraintError(error)) {
        throw new DatabaseError(
          'CONSTRAINT_VIOLATION',
          `Cannot update daily activity "${validatedId}" due to a duplicate date constraint.`,
          error,
        );
      }
      throw new DatabaseError(
        'QUERY_FAILED',
        `Failed to update daily activity "${validatedId}": ${getErrorMessage(error)}`,
        error,
      );
    }
  }

  async upsertByDate(input: CreateDailyActivityInput): Promise<DailyActivity> {
    const validated = validateCreateDailyActivityInput(input);
    const id = validated.id ?? generateId('act');

    try {
      await this.db.runAsync(
        `INSERT INTO ${SCHEMA_TABLES.dailyActivities} (${ACTIVITY_COLUMNS})
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(activity_date) DO UPDATE SET
           steps = excluded.steps,
           distance_km = excluded.distance_km,
           calories_burned = excluded.calories_burned,
           active_minutes = excluded.active_minutes`,
        id,
        validated.activityDate,
        validated.steps,
        validated.distanceKm,
        validated.caloriesBurned,
        validated.activeMinutes,
      );

      const saved = await this.findByDate(validated.activityDate);
      if (!saved) {
        throw new DatabaseError(
          'QUERY_FAILED',
          `Failed to reload daily activity after upsert for "${validated.activityDate}".`,
        );
      }
      return saved;
    } catch (error) {
      if (error instanceof DatabaseError) {
        throw error;
      }
      throw new DatabaseError(
        'QUERY_FAILED',
        `Failed to upsert daily activity for "${validated.activityDate}": ${getErrorMessage(error)}`,
        error,
      );
    }
  }

  async delete(id: string): Promise<boolean> {
    const validatedId = validateIdentifier(id, 'activityId');

    try {
      const result = await this.db.runAsync(
        `DELETE FROM ${SCHEMA_TABLES.dailyActivities} WHERE id = ?`,
        validatedId,
      );
      return result.changes > 0;
    } catch (error) {
      throw new DatabaseError(
        'QUERY_FAILED',
        `Failed to delete daily activity "${validatedId}": ${getErrorMessage(error)}`,
        error,
      );
    }
  }
}
