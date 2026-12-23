export type SqlBindValue = string | number | null;

export interface SqlRunResult {
  readonly changes: number;
  readonly lastInsertRowId: number;
}

/**
 * Minimal async SQLite client abstraction matching expo-sqlite's API.
 * Allows repositories and migrations to run against both real expo-sqlite
 * connections and deterministic in-memory test doubles without unsafe casts.
 */
export interface SqlDatabaseClient {
  execAsync(source: string): Promise<void>;
  runAsync(source: string, ...params: SqlBindValue[]): Promise<SqlRunResult>;
  getFirstAsync<T>(source: string, ...params: SqlBindValue[]): Promise<T | null>;
  getAllAsync<T>(source: string, ...params: SqlBindValue[]): Promise<T[]>;
  withTransactionAsync(task: () => Promise<void>): Promise<void>;
  closeAsync(): Promise<void>;
}

export interface MigrationDefinition {
  readonly version: number;
  readonly name: string;
  readonly up: (db: SqlDatabaseClient) => Promise<void>;
}

export interface AppliedMigration {
  readonly version: number;
  readonly name: string;
  readonly appliedAt: string;
}

export interface MigrationResult {
  readonly previousVersion: number;
  readonly currentVersion: number;
  readonly appliedVersions: readonly number[];
}

export type DatabaseErrorCode =
  | 'INIT_FAILED'
  | 'MIGRATION_FAILED'
  | 'QUERY_FAILED'
  | 'TRANSACTION_FAILED'
  | 'CONSTRAINT_VIOLATION'
  | 'NOT_FOUND'
  | 'DATA_CORRUPTION';

export interface DatabaseState {
  readonly status: 'idle' | 'initializing' | 'ready' | 'error';
  readonly schemaVersion: number | null;
  readonly error: string | null;
}
