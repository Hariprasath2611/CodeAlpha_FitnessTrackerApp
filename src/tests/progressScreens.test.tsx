import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { DatabaseProvider, type DatabaseContextValue } from '../context/DatabaseContext';
import { initializeDatabase } from '../database';
import { DashboardScreen } from '../screens/DashboardScreen';
import { ProgressScreen } from '../screens/ProgressScreen';
import { createDatabaseContext } from '../services';
import { formatLocalIsoDate, shiftIsoDate } from '../utils';
import { InMemorySqlDatabase } from './helpers/mockDatabase';

jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: jest.fn(),
}));

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

async function buildTestProviderValue(): Promise<{
  client: InMemorySqlDatabase;
  value: DatabaseContextValue;
}> {
  const client = new InMemorySqlDatabase();
  const connection = await initializeDatabase({ client });
  const context = createDatabaseContext(connection);

  const value: DatabaseContextValue = {
    state: {
      status: 'ready',
      schemaVersion: 1,
      error: null,
    },
    context,
    retry: jest.fn(),
    workoutsRevision: 0,
    notifyWorkoutsChanged: jest.fn(),
    activitiesRevision: 0,
    notifyActivitiesChanged: jest.fn(),
    goalsRevision: 0,
    notifyGoalsChanged: jest.fn(),
  };

  return { client, value };
}

describe('ProgressScreen and Dashboard progress overview', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('shows loading state while computing analytics', async () => {
    const { value } = await buildTestProviderValue();
    let resolveWorkouts!: (items: []) => void;
    jest
      .spyOn(value.context!.workoutService, 'listWorkouts')
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveWorkouts = resolve;
          }),
      );

    await render(
      <DatabaseProvider value={value}>
        <ProgressScreen />
      </DatabaseProvider>,
    );

    expect(screen.getByText('Calculating progress analytics...')).toBeTruthy();
    await act(async () => {
      resolveWorkouts([]);
    });
    expect(await screen.findByText('No records in this period')).toBeTruthy();
  });

  it('renders honest empty state with actions to log workouts and activities', async () => {
    const { value } = await buildTestProviderValue();
    const onAddWorkout = jest.fn();
    const onAddActivity = jest.fn();

    await render(
      <DatabaseProvider value={value}>
        <ProgressScreen onAddWorkout={onAddWorkout} onAddActivity={onAddActivity} />
      </DatabaseProvider>,
    );

    expect(await screen.findByText('No records in this period')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('analytics-add-workout-button'));
    await fireEvent.press(screen.getByTestId('analytics-add-activity-button'));

    expect(onAddWorkout).toHaveBeenCalledTimes(1);
    expect(onAddActivity).toHaveBeenCalledTimes(1);
  });

  it('shows full error state with retry when both sources fail', async () => {
    const { value } = await buildTestProviderValue();
    jest
      .spyOn(value.context!.workoutService, 'listWorkouts')
      .mockRejectedValueOnce(new Error('Workout read failed'));
    jest
      .spyOn(value.context!.dailyActivityService, 'listActivities')
      .mockRejectedValueOnce(new Error('Activity read failed'));

    await render(
      <DatabaseProvider value={value}>
        <ProgressScreen />
      </DatabaseProvider>,
    );

    expect(await screen.findByText('Could not load analytics')).toBeTruthy();
    await fireEvent.press(screen.getByText('Retry'));
    expect(await screen.findByText('No records in this period')).toBeTruthy();
  });

  it('isolates single-source failure while still displaying healthy workout insights', async () => {
    const today = formatLocalIsoDate();
    const { value } = await buildTestProviderValue();
    await value.context!.workoutService.createWorkout({
      name: 'Morning Run',
      category: 'cardio',
      durationMinutes: 40,
      caloriesBurned: 380,
      workoutDate: today,
    });
    jest
      .spyOn(value.context!.dailyActivityService, 'listActivities')
      .mockRejectedValueOnce(new Error('Activity query failed'));

    await render(
      <DatabaseProvider value={value}>
        <ProgressScreen />
      </DatabaseProvider>,
    );

    expect(await screen.findByText('Activity data error: Activity query failed')).toBeTruthy();
    expect(screen.getByTestId('workout-insights-section')).toBeTruthy();
    expect(screen.queryByTestId('activity-insights-section')).toBeNull();
  });

  it('renders metrics, charts, missing-day info, and supports period switching + custom validation', async () => {
    const today = formatLocalIsoDate();
    const olderDate = shiftIsoDate(today, -15);
    const { value } = await buildTestProviderValue();

    await value.context!.workoutService.createWorkout({
      name: 'Recent Run',
      category: 'cardio',
      durationMinutes: 35,
      caloriesBurned: 340,
      workoutDate: today,
    });
    await value.context!.workoutService.createWorkout({
      name: 'Earlier Lift',
      category: 'strength',
      durationMinutes: 50,
      caloriesBurned: 300,
      workoutDate: olderDate,
    });
    await value.context!.dailyActivityService.createActivity({
      activityDate: today,
      steps: 8500,
      distanceKm: 6.2,
      caloriesBurned: 360,
      activeMinutes: 54,
    });

    await render(
      <DatabaseProvider value={value}>
        <ProgressScreen />
      </DatabaseProvider>,
    );

    expect(await screen.findByTestId('chart-workout-duration')).toBeTruthy();
    expect(screen.getByTestId('chart-daily-steps')).toBeTruthy();
    expect(screen.getByTestId('chart-daily-distance')).toBeTruthy();
    expect(screen.getByTestId('chart-workout-frequency')).toBeTruthy();
    expect(screen.getByText(/Missing days: 6/)).toBeTruthy();
    expect(screen.getByText(/Last 7 days/)).toBeTruthy();

    await fireEvent.press(screen.getByTestId('period-chip-30d'));
    expect(await screen.findByText(/Last 30 days/)).toBeTruthy();
    expect(screen.getByText('85 min')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('period-chip-custom'));
    await fireEvent.changeText(screen.getByTestId('custom-start-date-input'), '2026-12-25');
    await fireEvent.changeText(screen.getByTestId('custom-end-date-input'), '2026-12-20');
    await fireEvent.press(screen.getByTestId('apply-custom-range-button'));
    expect(
      await screen.findByText('End date must not be earlier than start date.'),
    ).toBeTruthy();
  });

  it('refreshes analytics when workoutsRevision and activitiesRevision change', async () => {
    const today = formatLocalIsoDate();
    const { value } = await buildTestProviderValue();

    const { rerender } = await render(
      <DatabaseProvider value={value}>
        <ProgressScreen />
      </DatabaseProvider>,
    );

    expect(await screen.findByText('No records in this period')).toBeTruthy();

    await value.context!.workoutService.createWorkout({
      name: 'Tempo Run',
      category: 'cardio',
      durationMinutes: 45,
      caloriesBurned: 420,
      workoutDate: today,
    });

    const afterWorkout: DatabaseContextValue = {
      ...value,
      workoutsRevision: 1,
    };

    await rerender(
      <DatabaseProvider value={afterWorkout}>
        <ProgressScreen />
      </DatabaseProvider>,
    );

    expect((await screen.findAllByText('45 min')).length).toBeGreaterThanOrEqual(1);

    await value.context!.dailyActivityService.createActivity({
      activityDate: today,
      steps: 9100,
      distanceKm: 6.8,
      caloriesBurned: 390,
      activeMinutes: 58,
    });

    const afterActivity: DatabaseContextValue = {
      ...afterWorkout,
      activitiesRevision: 1,
    };

    await rerender(
      <DatabaseProvider value={afterActivity}>
        <ProgressScreen />
      </DatabaseProvider>,
    );

    expect(await screen.findByText('6.8 km')).toBeTruthy();
    expect(screen.getAllByText('9,100').length).toBeGreaterThanOrEqual(1);
  });

  it('shows Dashboard progress overview and navigates to Analytics tab', async () => {
    const today = formatLocalIsoDate();
    const { value } = await buildTestProviderValue();
    const onOpenProgress = jest.fn();

    await value.context!.workoutService.createWorkout({
      name: 'Cycling',
      category: 'cycling',
      durationMinutes: 40,
      caloriesBurned: 360,
      workoutDate: today,
    });
    await value.context!.dailyActivityService.createActivity({
      activityDate: today,
      steps: 7600,
      distanceKm: 5.5,
      caloriesBurned: 310,
      activeMinutes: 46,
    });

    await render(
      <DatabaseProvider value={value}>
        <DashboardScreen databaseState={value.state} onOpenProgress={onOpenProgress} />
      </DatabaseProvider>,
    );

    expect(await screen.findByTestId('dashboard-progress-overview')).toBeTruthy();
    expect(screen.getByText('1 of 7 days with activity logged · 1 workouts/wk')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('dashboard-open-progress-button'));
    expect(onOpenProgress).toHaveBeenCalledTimes(1);
  });
});
