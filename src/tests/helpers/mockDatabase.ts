import type {
  DailyActivityRow,
  FitnessGoalsRow,
  SqlBindValue,
  SqlDatabaseClient,
  SqlRunResult,
  WorkoutRow,
} from '../../types';

interface SchemaMigrationRecord {
  version: number;
  name: string;
  applied_at: string;
}

interface MockDatabaseSnapshot {
  migrations: SchemaMigrationRecord[];
  workouts: WorkoutRow[];
  dailyActivities: DailyActivityRow[];
  fitnessGoals: FitnessGoalsRow[];
  tables: string[];
  indexes: string[];
}

export class InMemorySqlDatabase implements SqlDatabaseClient {
  public readonly executedSql: string[] = [];
  public readonly runCalls: { sql: string; params: SqlBindValue[] }[] = [];
  public readonly tables = new Set<string>();
  public readonly indexes = new Set<string>();
  public closed = false;
  public failNextWith: Error | null = null;

  private migrations: SchemaMigrationRecord[] = [];
  private workouts: WorkoutRow[] = [];
  private dailyActivities: DailyActivityRow[] = [];
  private fitnessGoals: FitnessGoalsRow[] = [];

  private throwIfConfigured(): void {
    if (this.failNextWith) {
      const err = this.failNextWith;
      this.failNextWith = null;
      throw err;
    }
  }

  private snapshot(): MockDatabaseSnapshot {
    return {
      migrations: this.migrations.map((row) => ({ ...row })),
      workouts: this.workouts.map((row) => ({ ...row })),
      dailyActivities: this.dailyActivities.map((row) => ({ ...row })),
      fitnessGoals: this.fitnessGoals.map((row) => ({ ...row })),
      tables: [...this.tables],
      indexes: [...this.indexes],
    };
  }

  private restore(snapshot: MockDatabaseSnapshot): void {
    this.migrations = snapshot.migrations;
    this.workouts = snapshot.workouts;
    this.dailyActivities = snapshot.dailyActivities;
    this.fitnessGoals = snapshot.fitnessGoals;
    this.tables.clear();
    snapshot.tables.forEach((t) => this.tables.add(t));
    this.indexes.clear();
    snapshot.indexes.forEach((i) => this.indexes.add(i));
  }

  seedRawWorkout(row: WorkoutRow): void {
    this.workouts.push({ ...row });
  }

  seedRawActivity(row: DailyActivityRow): void {
    this.dailyActivities.push({ ...row });
  }

  async execAsync(source: string): Promise<void> {
    this.throwIfConfigured();
    this.executedSql.push(source);

    const tableMatches = source.matchAll(/CREATE\s+TABLE\s+IF\s+NOT\s+EXISTS\s+(\w+)/gi);
    for (const match of tableMatches) {
      this.tables.add(match[1]);
    }

    const indexMatches = source.matchAll(/CREATE\s+INDEX\s+IF\s+NOT\s+EXISTS\s+(\w+)/gi);
    for (const match of indexMatches) {
      this.indexes.add(match[1]);
    }
  }

  async runAsync(source: string, ...params: SqlBindValue[]): Promise<SqlRunResult> {
    this.throwIfConfigured();
    this.runCalls.push({ sql: source, params });
    const normalized = source.replace(/\s+/g, ' ').trim();

    if (normalized.startsWith('INSERT INTO schema_migrations')) {
      const version = params[0];
      const name = params[1];
      const applied_at = params[2];
      if (typeof version !== 'number' || typeof name !== 'string' || typeof applied_at !== 'string') {
        throw new Error('Invalid schema_migrations bind parameters');
      }
      if (this.migrations.some((m) => m.version === version)) {
        throw new Error('UNIQUE constraint failed: schema_migrations.version');
      }
      this.migrations.push({ version, name, applied_at });
      return { changes: 1, lastInsertRowId: version };
    }

    if (normalized.startsWith('INSERT INTO workouts')) {
      const [id, name, category, duration_minutes, calories_burned, workout_date, notes, created_at] =
        params;
      if (typeof id !== 'string') {
        throw new Error('Invalid workout id parameter');
      }
      if (this.workouts.some((w) => w.id === id)) {
        throw new Error('UNIQUE constraint failed: workouts.id');
      }
      this.workouts.push({
        id,
        name: String(name),
        category: String(category),
        duration_minutes: Number(duration_minutes),
        calories_burned: Number(calories_burned),
        workout_date: String(workout_date),
        notes: notes === null ? null : String(notes),
        created_at: String(created_at),
      });
      return { changes: 1, lastInsertRowId: this.workouts.length };
    }

    if (normalized.startsWith('UPDATE workouts SET')) {
      const id = params[params.length - 1];
      const index = this.workouts.findIndex((w) => w.id === id);
      if (index === -1) {
        return { changes: 0, lastInsertRowId: 0 };
      }

      const setMatch = /SET (.+) WHERE id = \?/i.exec(normalized);
      const fields = setMatch ? setMatch[1].split(',').map((part) => part.trim().split('=')[0].trim()) : [];
      const current = { ...this.workouts[index] };

      fields.forEach((field, idx) => {
        const value = params[idx];
        switch (field) {
          case 'name':
            current.name = String(value);
            break;
          case 'category':
            current.category = String(value);
            break;
          case 'duration_minutes':
            current.duration_minutes = Number(value);
            break;
          case 'calories_burned':
            current.calories_burned = Number(value);
            break;
          case 'workout_date':
            current.workout_date = String(value);
            break;
          case 'notes':
            current.notes = value === null ? null : String(value);
            break;
        }
      });

      this.workouts[index] = current;
      return { changes: 1, lastInsertRowId: 0 };
    }

    if (normalized.startsWith('DELETE FROM workouts WHERE id = ?')) {
      const id = params[0];
      const before = this.workouts.length;
      this.workouts = this.workouts.filter((w) => w.id !== id);
      return { changes: before - this.workouts.length, lastInsertRowId: 0 };
    }

    if (normalized.startsWith('INSERT INTO daily_activities')) {
      const [id, activity_date, steps, distance_km, calories_burned, active_minutes] = params;
      const isUpsert = normalized.includes('ON CONFLICT(activity_date) DO UPDATE');
      const existingByDate = this.dailyActivities.findIndex(
        (row) => row.activity_date === String(activity_date),
      );

      if (existingByDate !== -1) {
        if (!isUpsert) {
          throw new Error('UNIQUE constraint failed: daily_activities.activity_date');
        }
        this.dailyActivities[existingByDate] = {
          ...this.dailyActivities[existingByDate],
          steps: Number(steps),
          distance_km: Number(distance_km),
          calories_burned: Number(calories_burned),
          active_minutes: Number(active_minutes),
        };
        return { changes: 1, lastInsertRowId: existingByDate + 1 };
      }

      if (this.dailyActivities.some((row) => row.id === String(id))) {
        throw new Error('UNIQUE constraint failed: daily_activities.id');
      }

      this.dailyActivities.push({
        id: String(id),
        activity_date: String(activity_date),
        steps: Number(steps),
        distance_km: Number(distance_km),
        calories_burned: Number(calories_burned),
        active_minutes: Number(active_minutes),
      });
      return { changes: 1, lastInsertRowId: this.dailyActivities.length };
    }

    if (normalized.startsWith('UPDATE daily_activities SET')) {
      const id = params[params.length - 1];
      const index = this.dailyActivities.findIndex((row) => row.id === id);
      if (index === -1) {
        return { changes: 0, lastInsertRowId: 0 };
      }

      const setMatch = /SET (.+) WHERE id = \?/i.exec(normalized);
      const fields = setMatch ? setMatch[1].split(',').map((part) => part.trim().split('=')[0].trim()) : [];
      const current = { ...this.dailyActivities[index] };

      fields.forEach((field, idx) => {
        const value = params[idx];
        switch (field) {
          case 'activity_date': {
            const nextDate = String(value);
            if (
              this.dailyActivities.some((row, rowIdx) => rowIdx !== index && row.activity_date === nextDate)
            ) {
              throw new Error('UNIQUE constraint failed: daily_activities.activity_date');
            }
            current.activity_date = nextDate;
            break;
          }
          case 'steps':
            current.steps = Number(value);
            break;
          case 'distance_km':
            current.distance_km = Number(value);
            break;
          case 'calories_burned':
            current.calories_burned = Number(value);
            break;
          case 'active_minutes':
            current.active_minutes = Number(value);
            break;
        }
      });

      this.dailyActivities[index] = current;
      return { changes: 1, lastInsertRowId: 0 };
    }

    if (normalized.startsWith('INSERT INTO fitness_goals')) {
      const [id, daily_steps, daily_active_minutes, weekly_workouts, updated_at] = params;
      const existingIndex = this.fitnessGoals.findIndex((row) => row.id === String(id));
      const record: FitnessGoalsRow = {
        id: String(id),
        daily_steps: Number(daily_steps),
        daily_active_minutes: Number(daily_active_minutes),
        weekly_workouts: Number(weekly_workouts),
        updated_at: String(updated_at),
      };
      if (existingIndex !== -1) {
        this.fitnessGoals[existingIndex] = record;
      } else {
        this.fitnessGoals.push(record);
      }
      return { changes: 1, lastInsertRowId: 1 };
    }

    if (normalized.startsWith('DELETE FROM daily_activities WHERE id = ?')) {
      const id = params[0];
      const before = this.dailyActivities.length;
      this.dailyActivities = this.dailyActivities.filter((row) => row.id !== id);
      return { changes: before - this.dailyActivities.length, lastInsertRowId: 0 };
    }

    throw new Error(`Unsupported mock SQL runAsync query: ${normalized}`);
  }

  async getFirstAsync<T>(source: string, ...params: SqlBindValue[]): Promise<T | null> {
    this.throwIfConfigured();
    const normalized = source.replace(/\s+/g, ' ').trim();

    if (normalized.includes('SELECT MAX(version) AS version FROM schema_migrations')) {
      const maxVersion =
        this.migrations.length > 0
          ? Math.max(...this.migrations.map((m) => m.version))
          : null;
      return { version: maxVersion } as T;
    }

    const rows = await this.getAllAsync<T>(source, ...params);
    return rows.length > 0 ? rows[0] : null;
  }

  async getAllAsync<T>(source: string, ...params: SqlBindValue[]): Promise<T[]> {
    this.throwIfConfigured();
    const normalized = source.replace(/\s+/g, ' ').trim();

    if (normalized.includes('FROM schema_migrations')) {
      return [...this.migrations].sort((a, b) => a.version - b.version) as T[];
    }

    if (normalized.includes('FROM workouts')) {
      let result = [...this.workouts];
      let paramIndex = 0;

      if (normalized.includes('WHERE id = ?')) {
        const id = params[paramIndex++];
        result = result.filter((row) => row.id === id);
      } else {
        if (normalized.includes('category = ?')) {
          const category = params[paramIndex++];
          result = result.filter((row) => row.category === category);
        }
        if (normalized.includes('workout_date >= ?')) {
          const startDate = String(params[paramIndex++]);
          result = result.filter((row) => row.workout_date >= startDate);
        }
        if (normalized.includes('workout_date <= ?')) {
          const endDate = String(params[paramIndex++]);
          result = result.filter((row) => row.workout_date <= endDate);
        }
      }

      result.sort((a, b) => {
        if (a.workout_date !== b.workout_date) {
          return b.workout_date.localeCompare(a.workout_date);
        }
        return b.created_at.localeCompare(a.created_at);
      });

      if (normalized.includes('LIMIT ?')) {
        const limit = Number(params[paramIndex++]);
        const offset = normalized.includes('OFFSET ?') ? Number(params[paramIndex++]) : 0;
        result = result.slice(offset, offset + limit);
      }

      return result as T[];
    }

    if (normalized.includes('FROM fitness_goals')) {
      let result = [...this.fitnessGoals];
      if (normalized.includes('WHERE id = ?')) {
        const id = String(params[0]);
        result = result.filter((row) => row.id === id);
      }
      return result as T[];
    }

    if (normalized.includes('FROM daily_activities')) {
      let result = [...this.dailyActivities];
      let paramIndex = 0;

      if (normalized.includes('WHERE id = ?')) {
        const id = params[paramIndex++];
        result = result.filter((row) => row.id === id);
      } else if (normalized.includes('WHERE activity_date = ?')) {
        const date = String(params[paramIndex++]);
        result = result.filter((row) => row.activity_date === date);
      } else {
        if (normalized.includes('activity_date >= ?')) {
          const startDate = String(params[paramIndex++]);
          result = result.filter((row) => row.activity_date >= startDate);
        }
        if (normalized.includes('activity_date <= ?')) {
          const endDate = String(params[paramIndex++]);
          result = result.filter((row) => row.activity_date <= endDate);
        }
      }

      result.sort((a, b) => b.activity_date.localeCompare(a.activity_date));
      return result as T[];
    }

    throw new Error(`Unsupported mock SQL getAllAsync query: ${normalized}`);
  }

  async withTransactionAsync(task: () => Promise<void>): Promise<void> {
    const saved = this.snapshot();
    try {
      await task();
    } catch (error) {
      this.restore(saved);
      throw error;
    }
  }

  async closeAsync(): Promise<void> {
    this.throwIfConfigured();
    this.closed = true;
  }
}
