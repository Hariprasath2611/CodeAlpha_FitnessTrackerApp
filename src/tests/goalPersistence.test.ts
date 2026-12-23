import { DEFAULT_FITNESS_GOALS } from '../constants';
import {
  APP_MIGRATIONS,
  getCurrentSchemaVersion,
  INITIAL_MIGRATIONS,
  initializeDatabase,
  SCHEMA_TABLES,
} from '../database';
import { createDatabaseContext } from '../services';
import { DatabaseError, ValidationError } from '../utils';
import { InMemorySqlDatabase } from './helpers/mockDatabase';

jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: jest.fn(),
}));

describe('Fitness goals persistence and v2 migration', () => {
  it('upgrades an existing v1 database to v2 while preserving workouts and activities', async () => {
    const client = new InMemorySqlDatabase();
    const v1Connection = await initializeDatabase({
      client,
      migrations: INITIAL_MIGRATIONS,
    });
    const v1Context = createDatabaseContext(v1Connection);

    await v1Context.workoutService.createWorkout({
      id: 'w_keep',
      name: 'Preserved Run',
      category: 'cardio',
      durationMinutes: 30,
      caloriesBurned: 280,
      workoutDate: '2026-12-22',
    });
    await v1Context.dailyActivityService.createActivity({
      id: 'a_keep',
      activityDate: '2026-12-22',
      steps: 7500,
      distanceKm: 5.5,
      caloriesBurned: 310,
      activeMinutes: 45,
    });

    const v2Connection = await initializeDatabase({
      client,
      migrations: APP_MIGRATIONS,
    });
    expect(v2Connection.migrationResult).toEqual({
      previousVersion: 1,
      currentVersion: 2,
      appliedVersions: [2],
    });
    expect(client.tables.has(SCHEMA_TABLES.fitnessGoals)).toBe(true);
    expect(await getCurrentSchemaVersion(client)).toBe(2);

    const v2Context = createDatabaseContext(v2Connection);
    expect(await v2Context.workoutService.getWorkoutById('w_keep')).not.toBeNull();
    expect(await v2Context.dailyActivityService.getActivityById('a_keep')).not.toBeNull();

    // Idempotent on subsequent startup
    const reinit = await initializeDatabase({ client, migrations: APP_MIGRATIONS });
    expect(reinit.migrationResult.appliedVersions).toEqual([]);
  });

  it('returns default goals without writing when none are persisted, then saves and updates', async () => {
    const client = new InMemorySqlDatabase();
    const connection = await initializeDatabase({ client, migrations: APP_MIGRATIONS });
    const ctx = createDatabaseContext(connection);

    const initial = await ctx.goalService.getGoals();
    expect(initial.isDefault).toBe(true);
    expect(initial.goals.dailySteps).toBe(DEFAULT_FITNESS_GOALS.dailySteps);
    expect(await ctx.goalRepository.get()).toBeNull();

    const saved = await ctx.goalService.saveGoals({
      dailySteps: 10000,
      dailyActiveMinutes: 45,
      weeklyWorkouts: 5,
    });
    expect(saved.dailySteps).toBe(10000);

    const reloaded = await ctx.goalService.getGoals();
    expect(reloaded.isDefault).toBe(false);
    expect(reloaded.goals.dailyActiveMinutes).toBe(45);
    expect(reloaded.goals.weeklyWorkouts).toBe(5);

    const updated = await ctx.goalService.saveGoals({
      dailySteps: 12000,
      dailyActiveMinutes: 60,
      weeklyWorkouts: 6,
    });
    expect(updated.dailySteps).toBe(12000);
  });

  it('rejects invalid goals and wraps SQLite errors in DatabaseError', async () => {
    const client = new InMemorySqlDatabase();
    const connection = await initializeDatabase({ client, migrations: APP_MIGRATIONS });
    const ctx = createDatabaseContext(connection);

    await expect(
      ctx.goalService.saveGoals({
        dailySteps: 0,
        dailyActiveMinutes: -10,
        weeklyWorkouts: 50,
      }),
    ).rejects.toBeInstanceOf(ValidationError);

    client.failNextWith = new Error('SQLite write error');
    await expect(
      ctx.goalService.saveGoals({
        dailySteps: 8000,
        dailyActiveMinutes: 30,
        weeklyWorkouts: 4,
      }),
    ).rejects.toBeInstanceOf(DatabaseError);
  });
});
