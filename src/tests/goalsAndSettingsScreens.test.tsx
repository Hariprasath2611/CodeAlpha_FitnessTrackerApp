import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { APP_CONFIG } from '../constants';
import { DatabaseProvider, type DatabaseContextValue } from '../context/DatabaseContext';
import { APP_MIGRATIONS, initializeDatabase } from '../database';
import { DashboardScreen } from '../screens/DashboardScreen';
import { GoalsScreen } from '../screens/GoalsScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { createDatabaseContext } from '../services';
import type { GoalsLoadResult } from '../types';
import { formatLocalIsoDate } from '../utils';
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
  notifyGoalsSpy: jest.Mock;
}> {
  const client = new InMemorySqlDatabase();
  const connection = await initializeDatabase({ client, migrations: APP_MIGRATIONS });
  const context = createDatabaseContext(connection);
  const notifyGoalsSpy = jest.fn();

  const value: DatabaseContextValue = {
    state: {
      status: 'ready',
      schemaVersion: 2,
      error: null,
    },
    context,
    retry: jest.fn(),
    workoutsRevision: 0,
    notifyWorkoutsChanged: jest.fn(),
    activitiesRevision: 0,
    notifyActivitiesChanged: jest.fn(),
    goalsRevision: 0,
    notifyGoalsChanged: notifyGoalsSpy,
  };

  return { client, value, notifyGoalsSpy };
}

describe('GoalsScreen, Dashboard goals, and SettingsScreen', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('shows loading state, renders defaults, validates edits, and saves updated goals', async () => {
    const { value, notifyGoalsSpy } = await buildTestProviderValue();
    let resolveGoals!: (res: GoalsLoadResult) => void;
    const origGetGoals = value.context!.goalService.getGoals.bind(value.context!.goalService);

    jest.spyOn(value.context!.goalService, 'getGoals').mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveGoals = resolve;
        }),
    );

    await render(
      <DatabaseProvider value={value}>
        <GoalsScreen />
      </DatabaseProvider>,
    );

    expect(screen.getByText('Loading fitness goals...')).toBeTruthy();
    const initialGoals = await origGetGoals();
    await act(async () => {
      resolveGoals(initialGoals);
    });

    expect(await screen.findByTestId('goal-card-steps')).toBeTruthy();
    expect(screen.getByText(/Showing recommended default goals/)).toBeTruthy();

    await fireEvent.press(screen.getByTestId('edit-goals-button'));
    await fireEvent.changeText(screen.getByTestId('goal-steps-input'), '0');
    await fireEvent.press(screen.getByTestId('goal-submit-button'));
    expect(await screen.findByText('Daily step goal must be at least 1.')).toBeTruthy();

    await fireEvent.changeText(screen.getByTestId('goal-steps-input'), '10000');
    await fireEvent.changeText(screen.getByTestId('goal-active-minutes-input'), '45');
    await fireEvent.changeText(screen.getByTestId('goal-weekly-workouts-input'), '5');
    await fireEvent.press(screen.getByTestId('goal-submit-button'));

    await waitFor(() => expect(notifyGoalsSpy).toHaveBeenCalledTimes(1));
    expect(await screen.findByText('Fitness goals saved successfully.')).toBeTruthy();

    const stored = await value.context!.goalService.getGoals();
    expect(stored.isDefault).toBe(false);
    expect(stored.goals.dailySteps).toBe(10000);
  });

  it('shows error state and retries loading goals', async () => {
    const { value } = await buildTestProviderValue();
    jest
      .spyOn(value.context!.goalService, 'getGoals')
      .mockRejectedValueOnce(new Error('Goal read error'));

    await render(
      <DatabaseProvider value={value}>
        <GoalsScreen />
      </DatabaseProvider>,
    );

    expect(await screen.findByText('Could not load goals')).toBeTruthy();
    await fireEvent.press(screen.getByText('Retry'));
    expect(await screen.findByTestId('goal-card-steps')).toBeTruthy();
  });

  it('synchronizes Dashboard goal progress when goals, workouts, or activity change', async () => {
    const today = formatLocalIsoDate();
    const { value } = await buildTestProviderValue();
    const onOpenGoals = jest.fn();

    await value.context!.dailyActivityService.createActivity({
      activityDate: today,
      steps: 4000,
      distanceKm: 3.1,
      caloriesBurned: 180,
      activeMinutes: 30,
    });
    await value.context!.workoutService.createWorkout({
      name: 'Run',
      category: 'cardio',
      durationMinutes: 30,
      caloriesBurned: 280,
      workoutDate: today,
    });

    const { rerender } = await render(
      <DatabaseProvider value={value}>
        <DashboardScreen databaseState={value.state} onOpenGoals={onOpenGoals} />
      </DatabaseProvider>,
    );

    expect(await screen.findByTestId('dashboard-goals-section')).toBeTruthy();
    expect(screen.getByText('4,000 / 8,000 (50%)')).toBeTruthy();
    expect(screen.getByText('30 min / 30 min (100%)')).toBeTruthy();
    expect(screen.getByText('1 / 4 (25%)')).toBeTruthy();

    await value.context!.goalService.saveGoals({
      dailySteps: 4000,
      dailyActiveMinutes: 60,
      weeklyWorkouts: 2,
    });

    await rerender(
      <DatabaseProvider value={{ ...value, goalsRevision: 1 }}>
        <DashboardScreen databaseState={value.state} onOpenGoals={onOpenGoals} />
      </DatabaseProvider>,
    );

    expect(await screen.findByText('4,000 / 4,000 (100%)')).toBeTruthy();
    expect(screen.getByText('30 min / 60 min (50%)')).toBeTruthy();
    expect(screen.getByText('1 / 2 (50%)')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('dashboard-open-goals-button'));
    expect(onOpenGoals).toHaveBeenCalledTimes(1);
  });

  it('renders SettingsScreen info, local storage privacy note, and navigates to Goals', async () => {
    const navigation = {
      navigate: jest.fn(),
      goBack: jest.fn(),
      setOptions: jest.fn(),
    } as unknown as Parameters<typeof SettingsScreen>[0]['navigation'];

    await render(
      <SettingsScreen
        navigation={navigation}
        route={{ key: 's1', name: 'SettingsHome', params: undefined }}
      />,
    );

    expect(screen.getByTestId('settings-app-version').props.children).toBe(APP_CONFIG.version);
    expect(screen.getByTestId('settings-privacy-card')).toBeTruthy();
    expect(screen.getByTestId('settings-limitations-card')).toBeTruthy();

    const manageButton = screen.getByTestId('settings-manage-goals-button');
    expect(manageButton.props.accessibilityRole).toBe('button');
    expect(manageButton.props.accessibilityLabel).toBe('Manage Fitness Goals');

    await fireEvent.press(manageButton);
    expect(navigation.navigate).toHaveBeenCalledWith('Goals');
  });
});
