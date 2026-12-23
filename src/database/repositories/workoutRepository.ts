import { mapWorkoutRow } from '../../models/workout';
import type { SqlBindValue, SqlDatabaseClient } from '../../types/database';
import type {
  CreateWorkoutInput,
  UpdateWorkoutInput,
  Workout,
  WorkoutQueryOptions,
  WorkoutRow,
} from '../../types/workout';
import { getCurrentIsoTimestamp } from '../../utils/date';
import {
  DatabaseError,
  getErrorMessage,
  isUniqueConstraintError,
  NotFoundError,
} from '../../utils/errors';
import { generateId } from '../../utils/id';
import {
  validateCreateWorkoutInput,
  validateIdentifier,
  validateIsoDateField,
  validateUpdateWorkoutInput,
  validateWorkoutQueryOptions,
} from '../../utils/validation';
import { SCHEMA_TABLES } from '../schema';

const WORKOUT_COLUMNS =
  'id, name, category, duration_minutes, calories_burned, workout_date, notes, created_at';

export class WorkoutRepository {
  private readonly db: SqlDatabaseClient;

  constructor(db: SqlDatabaseClient) {
    this.db = db;
  }

  async create(input: CreateWorkoutInput): Promise<Workout> {
    const validated = validateCreateWorkoutInput(input);
    const id = validated.id ?? generateId('wrk');
    const createdAt = getCurrentIsoTimestamp();

    try {
      await this.db.runAsync(
        `INSERT INTO ${SCHEMA_TABLES.workouts} (${WORKOUT_COLUMNS})
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        id,
        validated.name,
        validated.category,
        validated.durationMinutes,
        validated.caloriesBurned,
        validated.workoutDate,
        validated.notes,
        createdAt,
      );

      return {
        id,
        name: validated.name,
        category: validated.category,
        durationMinutes: validated.durationMinutes,
        caloriesBurned: validated.caloriesBurned,
        workoutDate: validated.workoutDate,
        notes: validated.notes,
        createdAt,
      };
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new DatabaseError(
          'CONSTRAINT_VIOLATION',
          `A workout with id "${id}" already exists.`,
          error,
        );
      }
      throw new DatabaseError(
        'QUERY_FAILED',
        `Failed to create workout: ${getErrorMessage(error)}`,
        error,
      );
    }
  }

  async findById(id: string): Promise<Workout | null> {
    const validatedId = validateIdentifier(id, 'workoutId');

    try {
      const row = await this.db.getFirstAsync<WorkoutRow>(
        `SELECT ${WORKOUT_COLUMNS} FROM ${SCHEMA_TABLES.workouts} WHERE id = ?`,
        validatedId,
      );
      return row ? mapWorkoutRow(row) : null;
    } catch (error) {
      if (error instanceof DatabaseError) {
        throw error;
      }
      throw new DatabaseError(
        'QUERY_FAILED',
        `Failed to fetch workout "${validatedId}": ${getErrorMessage(error)}`,
        error,
      );
    }
  }

  async findByDate(workoutDate: string): Promise<Workout[]> {
    const validatedDate = validateIsoDateField(workoutDate, 'workoutDate');
    return this.findAll({ startDate: validatedDate, endDate: validatedDate });
  }

  async findAll(options: WorkoutQueryOptions = {}): Promise<Workout[]> {
    const validated = validateWorkoutQueryOptions(options);
    const clauses: string[] = [];
    const params: SqlBindValue[] = [];

    if (validated.category !== undefined) {
      clauses.push('category = ?');
      params.push(validated.category);
    }
    if (validated.startDate !== undefined) {
      clauses.push('workout_date >= ?');
      params.push(validated.startDate);
    }
    if (validated.endDate !== undefined) {
      clauses.push('workout_date <= ?');
      params.push(validated.endDate);
    }

    let sql = `SELECT ${WORKOUT_COLUMNS} FROM ${SCHEMA_TABLES.workouts}`;
    if (clauses.length > 0) {
      sql += ` WHERE ${clauses.join(' AND ')}`;
    }
    sql += ' ORDER BY workout_date DESC, created_at DESC';

    if (validated.limit !== undefined) {
      sql += ' LIMIT ?';
      params.push(validated.limit);
      if (validated.offset !== undefined) {
        sql += ' OFFSET ?';
        params.push(validated.offset);
      }
    }

    try {
      const rows = await this.db.getAllAsync<WorkoutRow>(sql, ...params);
      return rows.map(mapWorkoutRow);
    } catch (error) {
      if (error instanceof DatabaseError) {
        throw error;
      }
      throw new DatabaseError(
        'QUERY_FAILED',
        `Failed to query workouts: ${getErrorMessage(error)}`,
        error,
      );
    }
  }

  async update(id: string, input: UpdateWorkoutInput): Promise<Workout> {
    const validatedId = validateIdentifier(id, 'workoutId');
    const validated = validateUpdateWorkoutInput(input);

    const assignments: string[] = [];
    const params: SqlBindValue[] = [];

    if (validated.name !== undefined) {
      assignments.push('name = ?');
      params.push(validated.name);
    }
    if (validated.category !== undefined) {
      assignments.push('category = ?');
      params.push(validated.category);
    }
    if (validated.durationMinutes !== undefined) {
      assignments.push('duration_minutes = ?');
      params.push(validated.durationMinutes);
    }
    if (validated.caloriesBurned !== undefined) {
      assignments.push('calories_burned = ?');
      params.push(validated.caloriesBurned);
    }
    if (validated.workoutDate !== undefined) {
      assignments.push('workout_date = ?');
      params.push(validated.workoutDate);
    }
    if (validated.notes !== undefined) {
      assignments.push('notes = ?');
      params.push(validated.notes);
    }

    params.push(validatedId);

    try {
      const result = await this.db.runAsync(
        `UPDATE ${SCHEMA_TABLES.workouts} SET ${assignments.join(', ')} WHERE id = ?`,
        ...params,
      );

      if (result.changes === 0) {
        throw new NotFoundError('Workout', validatedId);
      }

      const updated = await this.findById(validatedId);
      if (!updated) {
        throw new NotFoundError('Workout', validatedId);
      }
      return updated;
    } catch (error) {
      if (error instanceof DatabaseError) {
        throw error;
      }
      throw new DatabaseError(
        'QUERY_FAILED',
        `Failed to update workout "${validatedId}": ${getErrorMessage(error)}`,
        error,
      );
    }
  }

  async delete(id: string): Promise<boolean> {
    const validatedId = validateIdentifier(id, 'workoutId');

    try {
      const result = await this.db.runAsync(
        `DELETE FROM ${SCHEMA_TABLES.workouts} WHERE id = ?`,
        validatedId,
      );
      return result.changes > 0;
    } catch (error) {
      throw new DatabaseError(
        'QUERY_FAILED',
        `Failed to delete workout "${validatedId}": ${getErrorMessage(error)}`,
        error,
      );
    }
  }
}
