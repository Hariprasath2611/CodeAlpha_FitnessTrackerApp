import { DailyActivityRepository, initializeDatabase } from '../database';
import { DatabaseError, NotFoundError, ValidationError } from '../utils';
import { InMemorySqlDatabase } from './helpers/mockDatabase';

jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: jest.fn(),
}));

describe('DailyActivityRepository', () => {
  let client: InMemorySqlDatabase;
  let repository: DailyActivityRepository;

  beforeEach(async () => {
    client = new InMemorySqlDatabase();
    await initializeDatabase({ client });
    repository = new DailyActivityRepository(client);
  });

  it('creates and fetches a daily activity record by id and by date', async () => {
    const created = await repository.create({
      id: 'act_20261223',
      activityDate: '2026-12-23',
      steps: 8500,
      distanceKm: 6.4,
      caloriesBurned: 380,
      activeMinutes: 52,
    });

    expect(created).toEqual({
      id: 'act_20261223',
      activityDate: '2026-12-23',
      steps: 8500,
      distanceKm: 6.4,
      caloriesBurned: 380,
      activeMinutes: 52,
    });

    expect(await repository.findById('act_20261223')).toEqual(created);
    expect(await repository.findByDate('2026-12-23')).toEqual(created);
    expect(await repository.findByDate('2026-12-22')).toBeNull();
  });

  it('queries daily activity records by date range in descending date order', async () => {
    await repository.create({
      activityDate: '2026-12-20',
      steps: 5000,
      distanceKm: 3.7,
      caloriesBurned: 210,
      activeMinutes: 30,
    });
    await repository.create({
      activityDate: '2026-12-22',
      steps: 9200,
      distanceKm: 7.0,
      caloriesBurned: 420,
      activeMinutes: 64,
    });
    await repository.create({
      activityDate: '2026-12-23',
      steps: 6100,
      distanceKm: 4.5,
      caloriesBurned: 275,
      activeMinutes: 40,
    });

    const results = await repository.findByDateRange({
      startDate: '2026-12-21',
      endDate: '2026-12-23',
    });

    expect(results.map((item) => item.activityDate)).toEqual(['2026-12-23', '2026-12-22']);
  });

  it('enforces unique activity dates on create', async () => {
    await repository.create({
      activityDate: '2026-12-23',
      steps: 4000,
      distanceKm: 3.0,
      caloriesBurned: 180,
      activeMinutes: 25,
    });

    await expect(
      repository.create({
        activityDate: '2026-12-23',
        steps: 6000,
        distanceKm: 4.5,
        caloriesBurned: 260,
        activeMinutes: 40,
      }),
    ).rejects.toMatchObject({
      dbCode: 'CONSTRAINT_VIOLATION',
    });
  });

  it('upserts by date cleanly while preserving the existing row id', async () => {
    const initial = await repository.upsertByDate({
      id: 'act_original',
      activityDate: '2026-12-23',
      steps: 3000,
      distanceKm: 2.2,
      caloriesBurned: 140,
      activeMinutes: 20,
    });

    const updated = await repository.upsertByDate({
      id: 'act_new_ignored',
      activityDate: '2026-12-23',
      steps: 7800,
      distanceKm: 5.9,
      caloriesBurned: 340,
      activeMinutes: 55,
    });

    expect(updated.id).toBe(initial.id);
    expect(updated.steps).toBe(7800);
    expect(updated.distanceKm).toBe(5.9);
  });

  it('updates and deletes daily activity records safely', async () => {
    const created = await repository.create({
      id: 'act_edit',
      activityDate: '2026-12-21',
      steps: 2000,
      distanceKm: 1.5,
      caloriesBurned: 90,
      activeMinutes: 15,
    });

    const updated = await repository.update(created.id, {
      steps: 4500,
      activeMinutes: 35,
    });

    expect(updated.steps).toBe(4500);
    expect(updated.activeMinutes).toBe(35);

    await expect(
      repository.update('missing_activity', { steps: 100 }),
    ).rejects.toBeInstanceOf(NotFoundError);

    expect(await repository.delete(created.id)).toBe(true);
    expect(await repository.delete(created.id)).toBe(false);
  });

  it('rejects duplicate date on update with DatabaseError(CONSTRAINT_VIOLATION)', async () => {
    await repository.create({
      id: 'act_day1',
      activityDate: '2026-12-20',
      steps: 5000,
      distanceKm: 3.5,
      caloriesBurned: 200,
      activeMinutes: 30,
    });
    await repository.create({
      id: 'act_day2',
      activityDate: '2026-12-21',
      steps: 6000,
      distanceKm: 4.5,
      caloriesBurned: 250,
      activeMinutes: 40,
    });

    await expect(
      repository.update('act_day2', { activityDate: '2026-12-20' }),
    ).rejects.toMatchObject({
      dbCode: 'CONSTRAINT_VIOLATION',
    });
  });

  it('rejects invalid inputs and reversed date ranges', async () => {
    await expect(
      repository.create({
        activityDate: '2026-12-23',
        steps: 100.5,
        distanceKm: -1,
        caloriesBurned: 0,
        activeMinutes: -5,
      }),
    ).rejects.toBeInstanceOf(ValidationError);

    await expect(
      repository.findByDateRange({
        startDate: '2026-12-25',
        endDate: '2026-12-20',
      }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it('rejects corrupted rows and wraps SQL errors', async () => {
    client.seedRawActivity({
      id: 'bad_act',
      activity_date: '2026-12-23',
      steps: -10,
      distance_km: 1,
      calories_burned: 50,
      active_minutes: 10,
    });

    await expect(repository.findById('bad_act')).rejects.toMatchObject({
      dbCode: 'DATA_CORRUPTION',
    });

    client.failNextWith = new Error('Read timeout');
    await expect(repository.findAll()).rejects.toBeInstanceOf(DatabaseError);
  });
});
