import { initializeDatabase, WorkoutRepository } from '../database';
import { DatabaseError, NotFoundError, ValidationError } from '../utils';
import { InMemorySqlDatabase } from './helpers/mockDatabase';

jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: jest.fn(),
}));

describe('WorkoutRepository', () => {
  let client: InMemorySqlDatabase;
  let repository: WorkoutRepository;

  beforeEach(async () => {
    client = new InMemorySqlDatabase();
    await initializeDatabase({ client });
    repository = new WorkoutRepository(client);
  });

  it('creates and retrieves a workout using parameterized SQL', async () => {
    const created = await repository.create({
      id: 'wrk_001',
      name: '  Morning Run  ',
      category: 'cardio',
      durationMinutes: 35,
      caloriesBurned: 320,
      workoutDate: '2026-12-23',
      notes: '  Steady pace around park  ',
    });

    expect(created).toMatchObject({
      id: 'wrk_001',
      name: 'Morning Run',
      category: 'cardio',
      durationMinutes: 35,
      caloriesBurned: 320,
      workoutDate: '2026-12-23',
      notes: 'Steady pace around park',
    });

    const insertCall = client.runCalls[client.runCalls.length - 1];
    expect(insertCall.sql).toContain('VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
    expect(insertCall.params[1]).toBe('Morning Run');

    const fetched = await repository.findById('wrk_001');
    expect(fetched).toEqual(created);
  });

  it('returns null when workout does not exist', async () => {
    expect(await repository.findById('missing_id')).toBeNull();
  });

  it('lists workouts filtered by category, date range, limit, and offset', async () => {
    await repository.create({
      id: 'wrk_1',
      name: 'Easy Walk',
      category: 'walking',
      durationMinutes: 25,
      caloriesBurned: 110,
      workoutDate: '2026-12-20',
    });
    await repository.create({
      id: 'wrk_2',
      name: 'Tempo Run',
      category: 'cardio',
      durationMinutes: 40,
      caloriesBurned: 420,
      workoutDate: '2026-12-22',
    });
    await repository.create({
      id: 'wrk_3',
      name: 'Recovery Run',
      category: 'cardio',
      durationMinutes: 30,
      caloriesBurned: 260,
      workoutDate: '2026-12-23',
    });

    const cardio = await repository.findAll({ category: 'cardio' });
    expect(cardio.map((w) => w.id)).toEqual(['wrk_3', 'wrk_2']);

    const byDate = await repository.findByDate('2026-12-22');
    expect(byDate.map((w) => w.id)).toEqual(['wrk_2']);

    const paged = await repository.findAll({ limit: 1, offset: 1 });
    expect(paged.map((w) => w.id)).toEqual(['wrk_2']);
  });

  it('updates an existing workout and throws NotFoundError for missing records', async () => {
    await repository.create({
      id: 'wrk_update',
      name: 'Strength Session',
      category: 'strength',
      durationMinutes: 45,
      caloriesBurned: 290,
      workoutDate: '2026-12-23',
    });

    const updated = await repository.update('wrk_update', {
      durationMinutes: 60,
      notes: 'Added deadlifts',
    });

    expect(updated.durationMinutes).toBe(60);
    expect(updated.notes).toBe('Added deadlifts');
    expect(updated.name).toBe('Strength Session');

    await expect(
      repository.update('does_not_exist', { name: 'Ghost' }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it('deletes an existing workout and returns false when absent', async () => {
    await repository.create({
      id: 'wrk_del',
      name: 'Cycling',
      category: 'cycling',
      durationMinutes: 50,
      caloriesBurned: 480,
      workoutDate: '2026-12-23',
    });

    expect(await repository.delete('wrk_del')).toBe(true);
    expect(await repository.delete('wrk_del')).toBe(false);
    expect(await repository.findById('wrk_del')).toBeNull();
  });

  it('maps duplicate primary key errors to DatabaseError(CONSTRAINT_VIOLATION)', async () => {
    await repository.create({
      id: 'dup_id',
      name: 'HIIT',
      category: 'hiit',
      durationMinutes: 20,
      caloriesBurned: 240,
      workoutDate: '2026-12-23',
    });

    await expect(
      repository.create({
        id: 'dup_id',
        name: 'Duplicate HIIT',
        category: 'hiit',
        durationMinutes: 25,
        caloriesBurned: 270,
        workoutDate: '2026-12-23',
      }),
    ).rejects.toMatchObject({
      dbCode: 'CONSTRAINT_VIOLATION',
    });
  });

  it('rejects corrupted rows returned by SQLite instead of unsafe casting', async () => {
    client.seedRawWorkout({
      id: 'bad_row',
      name: 'Corrupt',
      category: 'unknown_category',
      duration_minutes: 30,
      calories_burned: 200,
      workout_date: '2026-12-23',
      notes: null,
      created_at: '2026-12-23T06:00:00.000Z',
    });

    await expect(repository.findById('bad_row')).rejects.toMatchObject({
      dbCode: 'DATA_CORRUPTION',
    });
  });

  it('rejects invalid input before executing SQL', async () => {
    const callsBefore = client.runCalls.length;

    await expect(
      repository.create({
        name: '   ',
        category: 'cardio',
        durationMinutes: -10,
        caloriesBurned: -5,
        workoutDate: '2026-02-30',
      }),
    ).rejects.toBeInstanceOf(ValidationError);

    expect(client.runCalls.length).toBe(callsBefore);
  });

  it('wraps unexpected database failures in DatabaseError(QUERY_FAILED)', async () => {
    client.failNextWith = new Error('SQLite I/O error');

    await expect(repository.findAll()).rejects.toEqual(
      expect.any(DatabaseError),
    );
  });
});
