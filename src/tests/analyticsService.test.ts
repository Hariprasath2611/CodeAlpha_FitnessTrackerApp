import { initializeDatabase } from '../database';
import { AnalyticsService, createDatabaseContext, type FitnessDatabaseContext } from '../services';
import { buildFitnessAnalyticsSnapshot } from '../utils';
import { InMemorySqlDatabase } from './helpers/mockDatabase';

jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: jest.fn(),
}));

describe('AnalyticsService', () => {
  let client: InMemorySqlDatabase;
  let dbContext: FitnessDatabaseContext;
  let analyticsService: AnalyticsService;

  beforeEach(async () => {
    client = new InMemorySqlDatabase();
    const connection = await initializeDatabase({ client });
    dbContext = createDatabaseContext(connection);
    analyticsService = new AnalyticsService(
      dbContext.workoutService,
      dbContext.dailyActivityService,
    );
  });

  it('returns empty arrays and null errors when database is empty', async () => {
    const result = await analyticsService.loadAnalyticsSources();
    expect(result).toEqual({
      workouts: [],
      activities: [],
      workoutsError: null,
      activitiesError: null,
    });
  });

  it('retrieves both sources and filters accurately by selected date range', async () => {
    await dbContext.workoutService.createWorkout({
      name: 'Old Run',
      category: 'cardio',
      durationMinutes: 20,
      caloriesBurned: 190,
      workoutDate: '2026-11-01',
    });
    await dbContext.workoutService.createWorkout({
      name: 'Recent Lift',
      category: 'strength',
      durationMinutes: 50,
      caloriesBurned: 340,
      workoutDate: '2026-12-22',
    });
    await dbContext.dailyActivityService.createActivity({
      activityDate: '2026-12-23',
      steps: 8500,
      distanceKm: 6.2,
      caloriesBurned: 355,
      activeMinutes: 52,
    });

    const result = await analyticsService.loadAnalyticsSources();
    expect(result.workoutsError).toBeNull();
    expect(result.activitiesError).toBeNull();
    expect(result.workouts).toHaveLength(2);
    expect(result.activities).toHaveLength(1);

    const snapshot7d = buildFitnessAnalyticsSnapshot({
      period: '7d',
      workouts: result.workouts,
      activities: result.activities,
      referenceDate: '2026-12-23',
    });

    expect(snapshot7d.workouts.totalWorkouts).toBe(1);
    expect(snapshot7d.workouts.totalDurationMinutes).toBe(50);
    expect(snapshot7d.activity.recordedDays).toBe(1);
    expect(snapshot7d.activity.unrecordedDays).toBe(6);
  });

  it('surfaces a single data-source failure without discarding the healthy source', async () => {
    await dbContext.workoutService.createWorkout({
      name: 'Healthy Workout',
      category: 'cardio',
      durationMinutes: 30,
      caloriesBurned: 280,
      workoutDate: '2026-12-23',
    });
    jest
      .spyOn(dbContext.dailyActivityService, 'listActivities')
      .mockRejectedValueOnce(new Error('Activity table unavailable'));

    const result = await analyticsService.loadAnalyticsSources();
    expect(result.workouts).toHaveLength(1);
    expect(result.workoutsError).toBeNull();
    expect(result.activities).toEqual([]);
    expect(result.activitiesError).toBe('Activity table unavailable');
  });
});
