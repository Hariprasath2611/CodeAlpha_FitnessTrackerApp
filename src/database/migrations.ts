import type {
  AppliedMigration,
  MigrationDefinition,
  MigrationResult,
  SqlDatabaseClient,
} from '../types/database';
import { getCurrentIsoTimestamp } from '../utils/date';
import { DatabaseError, getErrorMessage } from '../utils/errors';
import {
  CREATE_DAILY_ACTIVITIES_INDEXES_SQL,
  CREATE_DAILY_ACTIVITIES_TABLE_SQL,
  CREATE_FITNESS_GOALS_TABLE_SQL,
  CREATE_SCHEMA_MIGRATIONS_TABLE_SQL,
  CREATE_WORKOUTS_INDEXES_SQL,
  CREATE_WORKOUTS_TABLE_SQL,
  SCHEMA_TABLES,
} from './schema';

interface SchemaMigrationRow {
  readonly version: number;
  readonly name: string;
  readonly applied_at: string;
}

/**
 * Initial v1 schema migrations (preserved for backward compatibility with v1 tests).
 */
export const INITIAL_MIGRATIONS: readonly MigrationDefinition[] = [
  {
    version: 1,
    name: 'initial_fitness_schema',
    up: async (db: SqlDatabaseClient): Promise<void> => {
      await db.execAsync(CREATE_WORKOUTS_TABLE_SQL);
      await db.execAsync(CREATE_WORKOUTS_INDEXES_SQL);
      await db.execAsync(CREATE_DAILY_ACTIVITIES_TABLE_SQL);
      await db.execAsync(CREATE_DAILY_ACTIVITIES_INDEXES_SQL);
    },
  },
];

export const FITNESS_GOALS_MIGRATION: MigrationDefinition = {
  version: 2,
  name: 'add_fitness_goals_table',
  up: async (db: SqlDatabaseClient): Promise<void> => {
    await db.execAsync(CREATE_FITNESS_GOALS_TABLE_SQL);
  },
};

/**
 * Full ordered migration list applied during application startup.
 */
export const APP_MIGRATIONS: readonly MigrationDefinition[] = [
  ...INITIAL_MIGRATIONS,
  FITNESS_GOALS_MIGRATION,
];

function sortAndValidateMigrations(
  migrations: readonly MigrationDefinition[],
): readonly MigrationDefinition[] {
  const seenVersions = new Set<number>();
  const sorted = [...migrations].sort((a, b) => a.version - b.version);

  for (const migration of sorted) {
    if (!Number.isInteger(migration.version) || migration.version <= 0) {
      throw new DatabaseError(
        'MIGRATION_FAILED',
        `Migration version must be a positive integer. Received: ${String(migration.version)}.`,
      );
    }
    if (migration.name.trim().length === 0) {
      throw new DatabaseError(
        'MIGRATION_FAILED',
        `Migration version ${migration.version} must have a non-empty name.`,
      );
    }
    if (seenVersions.has(migration.version)) {
      throw new DatabaseError(
        'MIGRATION_FAILED',
        `Duplicate migration version detected: ${migration.version}.`,
      );
    }
    seenVersions.add(migration.version);
  }

  return sorted;
}

export async function ensureMigrationsTable(db: SqlDatabaseClient): Promise<void> {
  try {
    await db.execAsync(CREATE_SCHEMA_MIGRATIONS_TABLE_SQL);
  } catch (error) {
    throw new DatabaseError(
      'MIGRATION_FAILED',
      `Failed to ensure schema_migrations table: ${getErrorMessage(error)}`,
      error,
    );
  }
}

export async function getAppliedMigrations(
  db: SqlDatabaseClient,
): Promise<readonly AppliedMigration[]> {
  try {
    const rows = await db.getAllAsync<SchemaMigrationRow>(
      `SELECT version, name, applied_at FROM ${SCHEMA_TABLES.migrations} ORDER BY version ASC`,
    );

    return rows.map((row) => ({
      version: row.version,
      name: row.name,
      appliedAt: row.applied_at,
    }));
  } catch (error) {
    throw new DatabaseError(
      'MIGRATION_FAILED',
      `Failed to read applied migrations: ${getErrorMessage(error)}`,
      error,
    );
  }
}

export async function getCurrentSchemaVersion(db: SqlDatabaseClient): Promise<number> {
  const row = await db.getFirstAsync<{ readonly version: number | null }>(
    `SELECT MAX(version) AS version FROM ${SCHEMA_TABLES.migrations}`,
  );
  return row?.version ?? 0;
}

/**
 * Applies all pending migrations sequentially inside individual transactions.
 * Failed migrations roll back and throw DatabaseError(MIGRATION_FAILED).
 */
export async function runMigrations(
  db: SqlDatabaseClient,
  migrations: readonly MigrationDefinition[] = INITIAL_MIGRATIONS,
): Promise<MigrationResult> {
  const ordered = sortAndValidateMigrations(migrations);
  await ensureMigrationsTable(db);

  const applied = await getAppliedMigrations(db);
  const appliedSet = new Set(applied.map((item) => item.version));
  const previousVersion = applied.length > 0 ? applied[applied.length - 1].version : 0;

  const latestDefinedVersion = ordered.length > 0 ? ordered[ordered.length - 1].version : 0;
  if (previousVersion > latestDefinedVersion) {
    throw new DatabaseError(
      'MIGRATION_FAILED',
      `Database schema version (${previousVersion}) is newer than supported version (${latestDefinedVersion}).`,
    );
  }

  const appliedVersions: number[] = [];

  for (const migration of ordered) {
    if (appliedSet.has(migration.version)) {
      continue;
    }

    try {
      await db.withTransactionAsync(async () => {
        await migration.up(db);
        await db.runAsync(
          `INSERT INTO ${SCHEMA_TABLES.migrations} (version, name, applied_at) VALUES (?, ?, ?)`,
          migration.version,
          migration.name,
          getCurrentIsoTimestamp(),
        );
      });
      appliedVersions.push(migration.version);
    } catch (error) {
      throw new DatabaseError(
        'MIGRATION_FAILED',
        `Migration v${migration.version} (${migration.name}) failed: ${getErrorMessage(error)}`,
        error,
      );
    }
  }

  const currentVersion =
    appliedVersions.length > 0
      ? appliedVersions[appliedVersions.length - 1]
      : previousVersion;

  return {
    previousVersion,
    currentVersion,
    appliedVersions,
  };
}
