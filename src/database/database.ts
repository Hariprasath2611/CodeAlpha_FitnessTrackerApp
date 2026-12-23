import * as SQLite from 'expo-sqlite';
import { APP_CONFIG } from '../constants/app';
import type { MigrationDefinition, MigrationResult, SqlDatabaseClient } from '../types/database';
import { DatabaseError, getErrorMessage } from '../utils/errors';
import { INITIAL_MIGRATIONS, runMigrations } from './migrations';

export interface DatabaseConnection {
  readonly client: SqlDatabaseClient;
  readonly databaseName: string;
  readonly migrationResult: MigrationResult;
}

export interface InitializeDatabaseOptions {
  readonly databaseName?: string;
  readonly client?: SqlDatabaseClient;
  readonly migrations?: readonly MigrationDefinition[];
}

/**
 * Wraps an expo-sqlite SQLiteDatabase instance in the minimal SqlDatabaseClient interface.
 */
function createExpoSqliteAdapter(db: SQLite.SQLiteDatabase): SqlDatabaseClient {
  return {
    execAsync: (source) => db.execAsync(source),
    runAsync: (source, ...params) => db.runAsync(source, ...params),
    getFirstAsync: <T>(source: string, ...params: (string | number | null)[]) =>
      db.getFirstAsync<T>(source, ...params),
    getAllAsync: <T>(source: string, ...params: (string | number | null)[]) =>
      db.getAllAsync<T>(source, ...params),
    withTransactionAsync: (task) => db.withTransactionAsync(task),
    closeAsync: () => db.closeAsync(),
  };
}

/**
 * Opens and initializes a SQLite database connection, applies SQLite PRAGMAs,
 * and executes all pending versioned migrations.
 */
export async function initializeDatabase(
  options: InitializeDatabaseOptions = {},
): Promise<DatabaseConnection> {
  const databaseName = options.databaseName ?? APP_CONFIG.databaseName;
  const migrations = options.migrations ?? INITIAL_MIGRATIONS;

  let client: SqlDatabaseClient;
  try {
    if (options.client) {
      client = options.client;
    } else {
      const nativeDb = await SQLite.openDatabaseAsync(databaseName);
      client = createExpoSqliteAdapter(nativeDb);
    }
  } catch (error) {
    throw new DatabaseError(
      'INIT_FAILED',
      `Failed to open database "${databaseName}": ${getErrorMessage(error)}`,
      error,
    );
  }

  try {
    await client.execAsync('PRAGMA foreign_keys = ON;');
    await client.execAsync('PRAGMA journal_mode = WAL;');
  } catch (error) {
    throw new DatabaseError(
      'INIT_FAILED',
      `Failed to configure SQLite PRAGMAs: ${getErrorMessage(error)}`,
      error,
    );
  }

  const migrationResult = await runMigrations(client, migrations);

  return {
    client,
    databaseName,
    migrationResult,
  };
}

/**
 * Runs a callback inside a database transaction and wraps failures in DatabaseError.
 */
export async function executeInTransaction<T>(
  db: SqlDatabaseClient,
  operation: () => Promise<T>,
): Promise<T> {
  let result!: T;
  try {
    await db.withTransactionAsync(async () => {
      result = await operation();
    });
    return result;
  } catch (error) {
    if (error instanceof DatabaseError) {
      throw error;
    }
    throw new DatabaseError(
      'TRANSACTION_FAILED',
      `Database transaction failed: ${getErrorMessage(error)}`,
      error,
    );
  }
}

export async function closeDatabase(connection: DatabaseConnection): Promise<void> {
  try {
    await connection.client.closeAsync();
  } catch (error) {
    throw new DatabaseError(
      'INIT_FAILED',
      `Failed to close database "${connection.databaseName}": ${getErrorMessage(error)}`,
      error,
    );
  }
}
