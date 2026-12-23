import {
  closeDatabase,
  executeInTransaction,
  getAppliedMigrations,
  getCurrentSchemaVersion,
  INITIAL_MIGRATIONS,
  initializeDatabase,
  runMigrations,
  SCHEMA_TABLES,
} from '../database';
import type { MigrationDefinition } from '../types';
import { DatabaseError } from '../utils';
import { InMemorySqlDatabase } from './helpers/mockDatabase';

jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: jest.fn(),
}));

describe('Database initialization and migrations (mocked SqlDatabaseClient)', () => {
  it('enables foreign keys and WAL mode, creates tables, indexes, and runs initial migration', async () => {
    const client = new InMemorySqlDatabase();

    const connection = await initializeDatabase({
      databaseName: 'test_fitness.db',
      client,
    });

    expect(connection.databaseName).toBe('test_fitness.db');
    expect(connection.migrationResult).toEqual({
      previousVersion: 0,
      currentVersion: 1,
      appliedVersions: [1],
    });

    expect(client.executedSql).toContain('PRAGMA foreign_keys = ON;');
    expect(client.executedSql).toContain('PRAGMA journal_mode = WAL;');

    expect(client.tables.has(SCHEMA_TABLES.migrations)).toBe(true);
    expect(client.tables.has(SCHEMA_TABLES.workouts)).toBe(true);
    expect(client.tables.has(SCHEMA_TABLES.dailyActivities)).toBe(true);

    expect(client.indexes.has('idx_workouts_workout_date')).toBe(true);
    expect(client.indexes.has('idx_workouts_category')).toBe(true);
    expect(client.indexes.has('idx_workouts_date_created')).toBe(true);
    expect(client.indexes.has('idx_daily_activities_date')).toBe(true);

    const version = await getCurrentSchemaVersion(client);
    expect(version).toBe(1);

    const applied = await getAppliedMigrations(client);
    expect(applied).toHaveLength(1);
    expect(applied[0].version).toBe(1);
    expect(applied[0].name).toBe('initial_fitness_schema');
  });

  it('is idempotent when re-initialized against an already migrated database', async () => {
    const client = new InMemorySqlDatabase();

    const first = await initializeDatabase({ client });
    const second = await initializeDatabase({ client });

    expect(first.migrationResult.appliedVersions).toEqual([1]);
    expect(second.migrationResult).toEqual({
      previousVersion: 1,
      currentVersion: 1,
      appliedVersions: [],
    });
  });

  it('applies newer migrations in version order', async () => {
    const client = new InMemorySqlDatabase();
    await initializeDatabase({ client });

    const migrations: MigrationDefinition[] = [
      ...INITIAL_MIGRATIONS,
      {
        version: 3,
        name: 'add_future_index',
        up: async (db) => {
          await db.execAsync('CREATE INDEX IF NOT EXISTS idx_workouts_name ON workouts(name);');
        },
      },
      {
        version: 2,
        name: 'add_goals_table',
        up: async (db) => {
          await db.execAsync('CREATE TABLE IF NOT EXISTS fitness_goals (id TEXT PRIMARY KEY);');
        },
      },
    ];

    const result = await runMigrations(client, migrations);
    expect(result).toEqual({
      previousVersion: 1,
      currentVersion: 3,
      appliedVersions: [2, 3],
    });
    expect(client.tables.has('fitness_goals')).toBe(true);
    expect(client.indexes.has('idx_workouts_name')).toBe(true);
  });

  it('rolls back failed migration changes and throws DatabaseError(MIGRATION_FAILED)', async () => {
    const client = new InMemorySqlDatabase();
    await initializeDatabase({ client });

    const failingMigrations: MigrationDefinition[] = [
      ...INITIAL_MIGRATIONS,
      {
        version: 2,
        name: 'broken_migration',
        up: async (db) => {
          await db.execAsync('CREATE TABLE IF NOT EXISTS partial_table (id TEXT PRIMARY KEY);');
          throw new Error('Simulated DDL failure');
        },
      },
    ];

    await expect(runMigrations(client, failingMigrations)).rejects.toMatchObject({
      name: 'DatabaseError',
      dbCode: 'MIGRATION_FAILED',
    });

    expect(client.tables.has('partial_table')).toBe(false);
    expect(await getCurrentSchemaVersion(client)).toBe(1);
  });

  it('rejects duplicate migration versions', async () => {
    const client = new InMemorySqlDatabase();
    const duplicateMigrations: MigrationDefinition[] = [
      ...INITIAL_MIGRATIONS,
      {
        version: 1,
        name: 'duplicate_v1',
        up: async () => {},
      },
    ];

    await expect(runMigrations(client, duplicateMigrations)).rejects.toThrow(DatabaseError);
  });

  it('rejects databases whose schema version is newer than supported migrations', async () => {
    const client = new InMemorySqlDatabase();
    await initializeDatabase({
      client,
      migrations: [
        ...INITIAL_MIGRATIONS,
        {
          version: 2,
          name: 'future_schema',
          up: async () => {},
        },
      ],
    });

    await expect(runMigrations(client, INITIAL_MIGRATIONS)).rejects.toMatchObject({
      dbCode: 'MIGRATION_FAILED',
    });
  });

  it('wraps PRAGMA errors in DatabaseError(INIT_FAILED)', async () => {
    const client = new InMemorySqlDatabase();
    client.failNextWith = new Error('Disk full');

    await expect(initializeDatabase({ client })).rejects.toMatchObject({
      name: 'DatabaseError',
      dbCode: 'INIT_FAILED',
    });
  });

  it('wraps transaction failures in DatabaseError(TRANSACTION_FAILED)', async () => {
    const client = new InMemorySqlDatabase();
    await initializeDatabase({ client });

    await expect(
      executeInTransaction(client, async () => {
        throw new Error('Unexpected write failure');
      }),
    ).rejects.toMatchObject({
      name: 'DatabaseError',
      dbCode: 'TRANSACTION_FAILED',
    });
  });

  it('closes database connection cleanly', async () => {
    const client = new InMemorySqlDatabase();
    const connection = await initializeDatabase({ client });

    await closeDatabase(connection);
    expect(client.closed).toBe(true);
  });
});
