import React from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { WorkoutForm } from '../components/WorkoutForm';
import { DatabaseProvider, type DatabaseContextValue } from '../context/DatabaseContext';
import { initializeDatabase } from '../database';
import { AddWorkoutScreen } from '../screens/AddWorkoutScreen';
import { DashboardScreen } from '../screens/DashboardScreen';
import { EditWorkoutScreen } from '../screens/EditWorkoutScreen';
import { WorkoutsScreen } from '../screens/WorkoutsScreen';
import { createDatabaseContext } from '../services';
import type { Workout } from '../types';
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
  notifySpy: jest.Mock;
}> {
  const client = new InMemorySqlDatabase();
  const connection = await initializeDatabase({ client });
  const context = createDatabaseContext(connection);
  const notifySpy = jest.fn();

  const value: DatabaseContextValue = {
    state: {
      status: 'ready',
      schemaVersion: 1,
      error: null,
    },
    context,
    retry: jest.fn(),
    workoutsRevision: 0,
    notifyWorkoutsChanged: notifySpy,
    activitiesRevision: 0,
    notifyActivitiesChanged: jest.fn(),
    goalsRevision: 0,
    notifyGoalsChanged: jest.fn(),
  };

  return { client, value, notifySpy };
}

function makeNavMock() {
  return {
    navigate: jest.fn(),
    goBack: jest.fn(),
    setOptions: jest.fn(),
  } as unknown as Parameters<typeof WorkoutsScreen>[0]['navigation'];
}

describe('Workout UI components and screens', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('WorkoutForm', () => {
    it('shows validation errors on invalid submission without calling onSubmit', async () => {
      const onSubmit = jest.fn().mockResolvedValue(undefined);
      const onCancel = jest.fn();

      await render(
        <WorkoutForm submitLabel="Save Workout" onSubmit={onSubmit} onCancel={onCancel} />,
      );

      await fireEvent.press(screen.getByTestId('workout-submit-button'));

      expect(await screen.findByText('Workout name is required.')).toBeTruthy();
      expect(screen.getByText('Duration in minutes is required.')).toBeTruthy();
      expect(screen.getByText('Calories burned is required (enter 0 if unknown).')).toBeTruthy();
      expect(onSubmit).not.toHaveBeenCalled();
    });

    it('submits valid data, selects category, prevents duplicate submits, and handles cancel', async () => {
      let resolveSubmit!: () => void;
      const onSubmit = jest.fn(
        () =>
          new Promise<void>((resolve) => {
            resolveSubmit = resolve;
          }),
      );
      const onCancel = jest.fn();

      await render(
        <WorkoutForm submitLabel="Save Workout" onSubmit={onSubmit} onCancel={onCancel} />,
      );

      await fireEvent.changeText(screen.getByTestId('workout-name-input'), 'Tempo Run');
      await fireEvent.press(screen.getByTestId('category-chip-hiit'));
      await fireEvent.changeText(screen.getByTestId('workout-duration-input'), '42');
      await fireEvent.changeText(screen.getByTestId('workout-calories-input'), '460');
      await fireEvent.changeText(screen.getByTestId('workout-date-input'), '2026-12-23');
      await fireEvent.changeText(screen.getByTestId('workout-notes-input'), 'Track intervals');

      await fireEvent.press(screen.getByTestId('workout-submit-button'));
      await fireEvent.press(screen.getByTestId('workout-submit-button'));

      await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
      expect(onSubmit).toHaveBeenCalledWith({
        name: 'Tempo Run',
        category: 'hiit',
        durationMinutes: 42,
        caloriesBurned: 460,
        workoutDate: '2026-12-23',
        notes: 'Track intervals',
      });

      resolveSubmit();
      await waitFor(() => expect(screen.getByText('Save Workout')).toBeTruthy());

      await fireEvent.press(screen.getByTestId('workout-cancel-button'));
      expect(onCancel).toHaveBeenCalledTimes(1);
    });

    it('displays database error returned by onSubmit', async () => {
      const onSubmit = jest.fn().mockRejectedValue(new Error('SQLite write failed'));

      await render(
        <WorkoutForm submitLabel="Save Workout" onSubmit={onSubmit} onCancel={jest.fn()} />,
      );

      await fireEvent.changeText(screen.getByTestId('workout-name-input'), 'Yoga');
      await fireEvent.changeText(screen.getByTestId('workout-duration-input'), '30');
      await fireEvent.changeText(screen.getByTestId('workout-calories-input'), '110');
      await fireEvent.changeText(screen.getByTestId('workout-date-input'), '2026-12-23');

      await fireEvent.press(screen.getByTestId('workout-submit-button'));

      expect(await screen.findByText('SQLite write failed')).toBeTruthy();
    });
  });

  describe('WorkoutsScreen', () => {
    it('shows empty state and navigates to AddWorkout', async () => {
      const { value } = await buildTestProviderValue();
      const navigation = makeNavMock();

      await render(
        <DatabaseProvider value={value}>
          <WorkoutsScreen
            navigation={navigation}
            route={{ key: 'h1', name: 'WorkoutHistory', params: undefined }}
          />
        </DatabaseProvider>,
      );

      expect(await screen.findByText('No workouts logged yet')).toBeTruthy();
      await fireEvent.press(screen.getByTestId('add-workout-button'));
      expect(navigation.navigate).toHaveBeenCalledWith('AddWorkout');
    });

    it('renders saved workouts and navigates to EditWorkout when tapped', async () => {
      const { value } = await buildTestProviderValue();
      const saved: Workout = await value.context!.workoutService.createWorkout({
        id: 'wrk_hist_1',
        name: 'Hill Cycling',
        category: 'cycling',
        durationMinutes: 50,
        caloriesBurned: 490,
        workoutDate: '2026-12-23',
      });
      const navigation = makeNavMock();

      await render(
        <DatabaseProvider value={value}>
          <WorkoutsScreen
            navigation={navigation}
            route={{ key: 'h2', name: 'WorkoutHistory', params: undefined }}
          />
        </DatabaseProvider>,
      );

      expect(await screen.findByText('Hill Cycling')).toBeTruthy();
      await fireEvent.press(screen.getByTestId(`workout-card-${saved.id}`));
      expect(navigation.navigate).toHaveBeenCalledWith('EditWorkout', { workoutId: saved.id });
    });

    it('shows error state and retries loading when database fails', async () => {
      const { client, value } = await buildTestProviderValue();
      client.failNextWith = new Error('Simulated read failure');
      const navigation = makeNavMock();

      await render(
        <DatabaseProvider value={value}>
          <WorkoutsScreen
            navigation={navigation}
            route={{ key: 'h3', name: 'WorkoutHistory', params: undefined }}
          />
        </DatabaseProvider>,
      );

      expect(await screen.findByText('Could not load workouts')).toBeTruthy();
      await fireEvent.press(screen.getByText('Retry'));
      expect(await screen.findByText('No workouts logged yet')).toBeTruthy();
    });
  });

  describe('AddWorkoutScreen & EditWorkoutScreen', () => {
    it('creates a workout and notifies listeners', async () => {
      const { value, notifySpy } = await buildTestProviderValue();
      const navigation = {
        navigate: jest.fn(),
        goBack: jest.fn(),
      } as unknown as Parameters<typeof AddWorkoutScreen>[0]['navigation'];

      await render(
        <DatabaseProvider value={value}>
          <AddWorkoutScreen
            navigation={navigation}
            route={{ key: 'a1', name: 'AddWorkout', params: undefined }}
          />
        </DatabaseProvider>,
      );

      await fireEvent.changeText(screen.getByTestId('workout-name-input'), 'Evening Run');
      await fireEvent.changeText(screen.getByTestId('workout-duration-input'), '35');
      await fireEvent.changeText(screen.getByTestId('workout-calories-input'), '315');
      await fireEvent.changeText(screen.getByTestId('workout-date-input'), '2026-12-23');
      await fireEvent.press(screen.getByTestId('workout-submit-button'));

      await waitFor(() => expect(navigation.goBack).toHaveBeenCalledTimes(1));
      expect(notifySpy).toHaveBeenCalledTimes(1);

      const stored = await value.context!.workoutService.listWorkouts();
      expect(stored).toHaveLength(1);
      expect(stored[0].name).toBe('Evening Run');
    });

    it('handles missing workout record on EditWorkoutScreen', async () => {
      const { value } = await buildTestProviderValue();
      const navigation = {
        navigate: jest.fn(),
        goBack: jest.fn(),
      } as unknown as Parameters<typeof EditWorkoutScreen>[0]['navigation'];

      await render(
        <DatabaseProvider value={value}>
          <EditWorkoutScreen
            navigation={navigation}
            route={{ key: 'e1', name: 'EditWorkout', params: { workoutId: 'nonexistent' } }}
          />
        </DatabaseProvider>,
      );

      expect(await screen.findByText('Workout not found')).toBeTruthy();
      await fireEvent.press(screen.getByText('Back to History'));
      expect(navigation.goBack).toHaveBeenCalledTimes(1);
    });

    it('updates and deletes an existing workout with confirmation', async () => {
      const { value, notifySpy } = await buildTestProviderValue();
      const created = await value.context!.workoutService.createWorkout({
        id: 'wrk_edit_1',
        name: 'Core Work',
        category: 'strength',
        durationMinutes: 20,
        caloriesBurned: 130,
        workoutDate: '2026-12-23',
      });
      const navigation = {
        navigate: jest.fn(),
        goBack: jest.fn(),
      } as unknown as Parameters<typeof EditWorkoutScreen>[0]['navigation'];

      const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

      await render(
        <DatabaseProvider value={value}>
          <EditWorkoutScreen
            navigation={navigation}
            route={{ key: 'e2', name: 'EditWorkout', params: { workoutId: created.id } }}
          />
        </DatabaseProvider>,
      );

      expect(await screen.findByDisplayValue('Core Work')).toBeTruthy();
      await fireEvent.changeText(screen.getByTestId('workout-name-input'), 'Core & Mobility');
      await fireEvent.press(screen.getByTestId('workout-submit-button'));

      await waitFor(() => expect(navigation.goBack).toHaveBeenCalledTimes(1));
      expect(notifySpy).toHaveBeenCalledTimes(1);

      const updated = await value.context!.workoutService.getWorkoutById(created.id);
      expect(updated?.name).toBe('Core & Mobility');

      await fireEvent.press(screen.getByTestId('workout-delete-button'));
      expect(alertSpy).toHaveBeenCalledTimes(1);
      const buttons = alertSpy.mock.calls[0][2];
      const deleteButton = buttons?.find((button) => button.text === 'Delete');
      await act(async () => {
        deleteButton?.onPress?.();
      });

      await waitFor(async () => {
        expect(await value.context!.workoutService.getWorkoutById(created.id)).toBeNull();
      });
      expect(notifySpy).toHaveBeenCalledTimes(2);
    });
  });

  describe('DashboardScreen', () => {
    it('shows real zeroed state when no workouts exist', async () => {
      const { value } = await buildTestProviderValue();

      await render(
        <DatabaseProvider value={value}>
          <DashboardScreen databaseState={value.state} />
        </DatabaseProvider>,
      );

      expect(await screen.findByText('No workouts stored yet')).toBeTruthy();
      expect(within(screen.getByTestId('stat-total-workouts')).getByText('0')).toBeTruthy();
      expect(within(screen.getByTestId('stat-total-duration')).getByText('0 min')).toBeTruthy();
      expect(within(screen.getByTestId('stat-total-calories')).getByText('0 kcal')).toBeTruthy();
    });

    it('aggregates persisted workouts accurately', async () => {
      const { value } = await buildTestProviderValue();
      await value.context!.workoutService.createWorkout({
        name: 'Run',
        category: 'cardio',
        durationMinutes: 30,
        caloriesBurned: 300,
        workoutDate: '2026-12-22',
      });
      await value.context!.workoutService.createWorkout({
        name: 'Lift',
        category: 'strength',
        durationMinutes: 45,
        caloriesBurned: 250,
        workoutDate: '2026-12-23',
      });

      await render(
        <DatabaseProvider value={value}>
          <DashboardScreen databaseState={value.state} />
        </DatabaseProvider>,
      );

      expect(await screen.findByText('Lift')).toBeTruthy();
      expect(within(screen.getByTestId('stat-total-workouts')).getByText('2')).toBeTruthy();
      expect(within(screen.getByTestId('stat-total-duration')).getByText('75 min')).toBeTruthy();
      expect(within(screen.getByTestId('stat-total-calories')).getByText('550 kcal')).toBeTruthy();
    });
  });
});
