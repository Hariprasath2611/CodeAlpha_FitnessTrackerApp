import { initializeDatabase } from '../database';
import { createDatabaseContext, type FitnessDatabaseContext } from '../services';
import { DatabaseError, NotFoundError, ValidationError } from '../utils';
import { InMemorySqlDatabase } from './helpers/mockDatabase';

jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: jest.fn(),
}));

describe('DailyActivityService end-to-end persistence flow', () => {
  let client: InMemorySqlDatabase;
  let dbContext: FitnessDatabaseContext;

  beforeEach(async () => {
    client = new InMemorySqlDatabase();
    const connection = await initializeDatabase({ client });
    dbContext = createDatabaseContext(connection);
  });

  it('supports create, getById, getByDate, list, update, and delete lifecycle', async () => {
    const created = await dbContext.dailyActivityService.createActivity({
      activityDate: '2026-12-23',
      steps: 8200,
      distanceKm: 6.1,
      caloriesBurned: 345,
      activeMinutes: 50,
    });

    expect(await dbContext.dailyActivityService.getActivityById(created.id)).toEqual(created);
    expect(await dbContext.dailyActivityService.getActivityByDate('2026-12-23')).toEqual(created);
    expect(await dbContext.dailyActivityService.listActivities()).toHaveLength(1);

    const updated = await dbContext.dailyActivityService.updateActivity(created.id, {
      steps: 9400,
      distanceKm: 7.0,
      caloriesBurned: 390,
      activeMinutes: 60,
    });

    expect(updated.steps).toBe(9400);
    expect(updated.distanceKm).toBe(7.0);
    expect(updated.activeMinutes).toBe(60);

    const deleted = await dbContext.dailyActivityService.deleteActivity(created.id);
    expect(deleted).toBe(true);
    expect(await dbContext.dailyActivityService.getActivityById(created.id)).toBeNull();
    expect(await dbContext.dailyActivityService.listActivities()).toEqual([]);
  });

  it('orders activity history chronologically (newest date first)', async () => {
    await dbContext.dailyActivityService.createActivity({
      activityDate: '2026-12-20',
      steps: 4500,
      distanceKm: 3.3,
      caloriesBurned: 190,
      activeMinutes: 28,
    });
    await dbContext.dailyActivityService.createActivity({
      activityDate: '2026-12-23',
      steps: 9100,
      distanceKm: 6.8,
      caloriesBurned: 380,
      activeMinutes: 56,
    });
    await dbContext.dailyActivityService.createActivity({
      activityDate: '2026-12-21',
      steps: 6000,
      distanceKm: 4.5,
      caloriesBurned: 260,
      activeMinutes: 40,
    });

    const history = await dbContext.dailyActivityService.listActivities();
    expect(history.map((item) => item.activityDate)).toEqual([
      '2026-12-23',
      '2026-12-21',
      '2026-12-20',
    ]);
  });

  it('rejects duplicate dates without silently overwriting existing records', async () => {
    const existing = await dbContext.dailyActivityService.createActivity({
      activityDate: '2026-12-23',
      steps: 5000,
      distanceKm: 3.8,
      caloriesBurned: 210,
      activeMinutes: 30,
    });

    await expect(
      dbContext.dailyActivityService.createActivity({
        activityDate: '2026-12-23',
        steps: 9999,
        distanceKm: 7.5,
        caloriesBurned: 420,
        activeMinutes: 65,
      }),
    ).rejects.toMatchObject({
      dbCode: 'CONSTRAINT_VIOLATION',
    });

    expect(await dbContext.dailyActivityService.getActivityByDate('2026-12-23')).toEqual(existing);
  });

  it('rejects invalid input, handles missing records, and wraps DB failures', async () => {
    await expect(
      dbContext.dailyActivityService.createActivity({
        activityDate: '2026-02-30',
        steps: -1,
        distanceKm: -2,
        caloriesBurned: Number.NaN,
        activeMinutes: 12.5,
      }),
    ).rejects.toBeInstanceOf(ValidationError);

    expect(await dbContext.dailyActivityService.getActivityById('missing')).toBeNull();
    await expect(
      dbContext.dailyActivityService.updateActivity('missing', { steps: 100 }),
    ).rejects.toBeInstanceOf(NotFoundError);
    expect(await dbContext.dailyActivityService.deleteActivity('missing')).toBe(false);

    client.failNextWith = new Error('Storage read error');
    await expect(dbContext.dailyActivityService.listActivities()).rejects.toBeInstanceOf(
      DatabaseError,
    );
  });
});
