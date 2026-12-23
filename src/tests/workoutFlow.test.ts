import { initializeDatabase } from '../database';
import { createDatabaseContext, type FitnessDatabaseContext } from '../services';
import { DatabaseError, NotFoundError, ValidationError } from '../utils';
import { InMemorySqlDatabase } from './helpers/mockDatabase';

jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: jest.fn(),
}));

describe('WorkoutService end-to-end persistence flow', () => {
  let client: InMemorySqlDatabase;
  let dbContext: FitnessDatabaseContext;

  beforeEach(async () => {
    client = new InMemorySqlDatabase();
    const connection = await initializeDatabase({ client });
    dbContext = createDatabaseContext(connection);
  });

  it('supports full create, list, getById, update, and delete lifecycle', async () => {
    const created = await dbContext.workoutService.createWorkout({
      name: 'Strength Circuit',
      category: 'strength',
      durationMinutes: 40,
      caloriesBurned: 310,
      workoutDate: '2026-12-23',
      notes: '3 sets',
    });

    const fetched = await dbContext.workoutService.getWorkoutById(created.id);
    expect(fetched).toEqual(created);

    const listAfterCreate = await dbContext.workoutService.listWorkouts();
    expect(listAfterCreate).toHaveLength(1);

    const updated = await dbContext.workoutService.updateWorkout(created.id, {
      name: 'Full Body Strength',
      durationMinutes: 55,
      caloriesBurned: 420,
    });
    expect(updated.name).toBe('Full Body Strength');
    expect(updated.durationMinutes).toBe(55);
    expect(updated.caloriesBurned).toBe(420);

    const deleted = await dbContext.workoutService.deleteWorkout(created.id);
    expect(deleted).toBe(true);
    expect(await dbContext.workoutService.getWorkoutById(created.id)).toBeNull();
    expect(await dbContext.workoutService.listWorkouts()).toEqual([]);
  });

  it('orders workout history chronologically (newest date first)', async () => {
    await dbContext.workoutService.createWorkout({
      name: 'Earlier Session',
      category: 'walking',
      durationMinutes: 25,
      caloriesBurned: 120,
      workoutDate: '2026-12-20',
    });
    await dbContext.workoutService.createWorkout({
      name: 'Latest Session',
      category: 'cardio',
      durationMinutes: 30,
      caloriesBurned: 290,
      workoutDate: '2026-12-23',
    });

    const history = await dbContext.workoutService.listWorkouts();
    expect(history.map((item) => item.name)).toEqual(['Latest Session', 'Earlier Session']);
  });

  it('rejects invalid input, handles missing records, and wraps DB failures', async () => {
    await expect(
      dbContext.workoutService.createWorkout({
        name: '',
        category: 'cardio',
        durationMinutes: -5,
        caloriesBurned: -1,
        workoutDate: 'invalid',
      }),
    ).rejects.toBeInstanceOf(ValidationError);

    expect(await dbContext.workoutService.getWorkoutById('missing')).toBeNull();
    await expect(
      dbContext.workoutService.updateWorkout('missing', { name: 'Updated' }),
    ).rejects.toBeInstanceOf(NotFoundError);
    expect(await dbContext.workoutService.deleteWorkout('missing')).toBe(false);

    client.failNextWith = new Error('Storage read failure');
    await expect(dbContext.workoutService.listWorkouts()).rejects.toBeInstanceOf(DatabaseError);
  });
});
