import {
  closeDatabase,
  initializeDatabase,
  type DatabaseConnection,
  type InitializeDatabaseOptions,
} from '../database/database';
import { APP_MIGRATIONS } from '../database/migrations';
import { DailyActivityRepository } from '../database/repositories/dailyActivityRepository';
import { GoalRepository } from '../database/repositories/goalRepository';
import { WorkoutRepository } from '../database/repositories/workoutRepository';
import { DailyActivityService } from './dailyActivityService';
import { GoalService } from './goalService';
import { WorkoutService } from './workoutService';

export interface FitnessDatabaseContext {
  readonly connection: DatabaseConnection;
  readonly workoutRepository: WorkoutRepository;
  readonly dailyActivityRepository: DailyActivityRepository;
  readonly goalRepository: GoalRepository;
  readonly workoutService: WorkoutService;
  readonly dailyActivityService: DailyActivityService;
  readonly goalService: GoalService;
}

let activeContextPromise: Promise<FitnessDatabaseContext> | null = null;

export function createDatabaseContext(connection: DatabaseConnection): FitnessDatabaseContext {
  const workoutRepository = new WorkoutRepository(connection.client);
  const dailyActivityRepository = new DailyActivityRepository(connection.client);
  const goalRepository = new GoalRepository(connection.client);

  return {
    connection,
    workoutRepository,
    dailyActivityRepository,
    goalRepository,
    workoutService: new WorkoutService(workoutRepository),
    dailyActivityService: new DailyActivityService(dailyActivityRepository),
    goalService: new GoalService(goalRepository),
  };
}

/**
 * Returns the singleton initialized database context for the application.
 * Clears cached failure promises so callers can retry initialization safely.
 */
export async function getDatabaseContext(
  options?: InitializeDatabaseOptions,
): Promise<FitnessDatabaseContext> {
  if (!activeContextPromise) {
    activeContextPromise = initializeDatabase({
      migrations: APP_MIGRATIONS,
      ...options,
    })
      .then(createDatabaseContext)
      .catch((error: unknown) => {
        activeContextPromise = null;
        throw error;
      });
  }
  return activeContextPromise;
}

export async function resetDatabaseContext(): Promise<void> {
  if (!activeContextPromise) {
    return;
  }
  const current = await activeContextPromise.catch(() => null);
  activeContextPromise = null;
  if (current) {
    await closeDatabase(current.connection);
  }
}
