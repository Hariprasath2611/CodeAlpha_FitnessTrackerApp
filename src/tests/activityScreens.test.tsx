import React from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { DailyActivityForm } from '../components/DailyActivityForm';
import { DatabaseProvider, type DatabaseContextValue } from '../context/DatabaseContext';
import { initializeDatabase } from '../database';
import { ActivityScreen } from '../screens/ActivityScreen';
import { AddActivityScreen } from '../screens/AddActivityScreen';
import { DashboardScreen } from '../screens/DashboardScreen';
import { EditActivityScreen } from '../screens/EditActivityScreen';
import { createDatabaseContext } from '../services';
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
  notifyActivitiesSpy: jest.Mock;
}> {
  const client = new InMemorySqlDatabase();
  const connection = await initializeDatabase({ client });
  const context = createDatabaseContext(connection);
  const notifyActivitiesSpy = jest.fn();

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
    notifyActivitiesChanged: notifyActivitiesSpy,
    goalsRevision: 0,
    notifyGoalsChanged: jest.fn(),
  };

  return { client, value, notifyActivitiesSpy };
}

function makeActivityNavMock() {
  return {
    navigate: jest.fn(),
    goBack: jest.fn(),
    setOptions: jest.fn(),
  } as unknown as Parameters<typeof ActivityScreen>[0]['navigation'];
}

describe('Daily activity UI components and screens', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('DailyActivityForm', () => {
    it('shows validation errors on empty submission without calling onSubmit', async () => {
      const onSubmit = jest.fn().mockResolvedValue(undefined);
      const onCancel = jest.fn();

      await render(
        <DailyActivityForm submitLabel="Save Activity" onSubmit={onSubmit} onCancel={onCancel} />,
      );

      await fireEvent.press(screen.getByTestId('activity-submit-button'));

      expect(await screen.findByText('Steps is required (enter 0 if none).')).toBeTruthy();
      expect(screen.getByText('Distance in km is required (enter 0 if none).')).toBeTruthy();
      expect(screen.getByText('Calories burned is required (enter 0 if none).')).toBeTruthy();
      expect(screen.getByText('Active minutes is required (enter 0 if none).')).toBeTruthy();
      expect(onSubmit).not.toHaveBeenCalled();
    });

    it('submits valid data, prevents duplicate submits, and handles cancel', async () => {
      let resolveSubmit!: () => void;
      const onSubmit = jest.fn(
        () =>
          new Promise<void>((resolve) => {
            resolveSubmit = resolve;
          }),
      );
      const onCancel = jest.fn();

      await render(
        <DailyActivityForm submitLabel="Save Activity" onSubmit={onSubmit} onCancel={onCancel} />,
      );

      await fireEvent.changeText(screen.getByTestId('activity-date-input'), '2026-12-23');
      await fireEvent.changeText(screen.getByTestId('activity-steps-input'), '7500');
      await fireEvent.changeText(screen.getByTestId('activity-distance-input'), '5.6');
      await fireEvent.changeText(screen.getByTestId('activity-calories-input'), '320');
      await fireEvent.changeText(screen.getByTestId('activity-minutes-input'), '48');

      await fireEvent.press(screen.getByTestId('activity-submit-button'));
      await fireEvent.press(screen.getByTestId('activity-submit-button'));

      await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
      expect(onSubmit).toHaveBeenCalledWith({
        activityDate: '2026-12-23',
        steps: 7500,
        distanceKm: 5.6,
        caloriesBurned: 320,
        activeMinutes: 48,
      });

      resolveSubmit();
      await waitFor(() => expect(screen.getByText('Save Activity')).toBeTruthy());

      await fireEvent.press(screen.getByTestId('activity-cancel-button'));
      expect(onCancel).toHaveBeenCalledTimes(1);
    });

    it('displays service/database errors without crashing', async () => {
      const onSubmit = jest.fn().mockRejectedValue(new Error('SQLite write failed'));

      await render(
        <DailyActivityForm submitLabel="Save Activity" onSubmit={onSubmit} onCancel={jest.fn()} />,
      );

      await fireEvent.changeText(screen.getByTestId('activity-date-input'), '2026-12-23');
      await fireEvent.changeText(screen.getByTestId('activity-steps-input'), '4000');
      await fireEvent.changeText(screen.getByTestId('activity-distance-input'), '3.0');
      await fireEvent.changeText(screen.getByTestId('activity-calories-input'), '180');
      await fireEvent.changeText(screen.getByTestId('activity-minutes-input'), '25');

      await fireEvent.press(screen.getByTestId('activity-submit-button'));
      expect(await screen.findByText('SQLite write failed')).toBeTruthy();
    });
  });

  describe('ActivityScreen', () => {
    it('shows empty state when no activity exists and navigates to AddActivity', async () => {
      const { value } = await buildTestProviderValue();
      const navigation = makeActivityNavMock();

      await render(
        <DatabaseProvider value={value}>
          <ActivityScreen
            navigation={navigation}
            route={{ key: 'ah1', name: 'ActivityHistory', params: undefined }}
          />
        </DatabaseProvider>,
      );

      expect(await screen.findByText('No activity logged for today')).toBeTruthy();
      expect(screen.getByText('No daily activity records saved yet.')).toBeTruthy();

      await fireEvent.press(screen.getByTestId('add-activity-button'));
      expect(navigation.navigate).toHaveBeenCalledWith('AddActivity');
    });

    it('shows loading state while fetching activity records', async () => {
      const { value } = await buildTestProviderValue();
      let resolveList!: (items: []) => void;
      jest
        .spyOn(value.context!.dailyActivityService, 'listActivities')
        .mockImplementationOnce(
          () =>
            new Promise((resolve) => {
              resolveList = resolve;
            }),
        );
      const navigation = makeActivityNavMock();

      await render(
        <DatabaseProvider value={value}>
          <ActivityScreen
            navigation={navigation}
            route={{ key: 'ah_load', name: 'ActivityHistory', params: undefined }}
          />
        </DatabaseProvider>,
      );

      expect(screen.getByText('Loading daily activity...')).toBeTruthy();
      await act(async () => {
        resolveList([]);
      });
      expect(await screen.findByText('No activity logged for today')).toBeTruthy();
    });

    it('displays today summary and chronological history, and opens EditActivity on press', async () => {
      const today = formatLocalIsoDate();
      const { value } = await buildTestProviderValue();
      const todayRecord = await value.context!.dailyActivityService.createActivity({
        id: 'act_today',
        activityDate: today,
        steps: 8800,
        distanceKm: 6.4,
        caloriesBurned: 360,
        activeMinutes: 55,
      });
      await value.context!.dailyActivityService.createActivity({
        id: 'act_prev',
        activityDate: '2026-01-01',
        steps: 4200,
        distanceKm: 3.1,
        caloriesBurned: 190,
        activeMinutes: 28,
      });
      const navigation = makeActivityNavMock();

      await render(
        <DatabaseProvider value={value}>
          <ActivityScreen
            navigation={navigation}
            route={{ key: 'ah2', name: 'ActivityHistory', params: undefined }}
          />
        </DatabaseProvider>,
      );

      expect(await screen.findByTestId('today-activity-card')).toBeTruthy();
      expect(screen.getAllByText('8,800').length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText('2026-01-01')).toBeTruthy();

      await fireEvent.press(screen.getByTestId(`activity-card-${todayRecord.id}`));
      expect(navigation.navigate).toHaveBeenCalledWith('EditActivity', {
        activityId: todayRecord.id,
      });
    });

    it('shows error state and retries when database read fails', async () => {
      const { client, value } = await buildTestProviderValue();
      client.failNextWith = new Error('Activity read failed');
      const navigation = makeActivityNavMock();

      await render(
        <DatabaseProvider value={value}>
          <ActivityScreen
            navigation={navigation}
            route={{ key: 'ah3', name: 'ActivityHistory', params: undefined }}
          />
        </DatabaseProvider>,
      );

      expect(await screen.findByText('Could not load activity')).toBeTruthy();
      await fireEvent.press(screen.getByText('Retry'));
      expect(await screen.findByText('No activity logged for today')).toBeTruthy();
    });
  });

  describe('AddActivityScreen & EditActivityScreen', () => {
    it('creates a daily activity record and notifies listeners', async () => {
      const { value, notifyActivitiesSpy } = await buildTestProviderValue();
      const navigation = {
        navigate: jest.fn(),
        goBack: jest.fn(),
      } as unknown as Parameters<typeof AddActivityScreen>[0]['navigation'];

      await render(
        <DatabaseProvider value={value}>
          <AddActivityScreen
            navigation={navigation}
            route={{ key: 'aa1', name: 'AddActivity', params: undefined }}
          />
        </DatabaseProvider>,
      );

      await fireEvent.changeText(screen.getByTestId('activity-date-input'), '2026-12-23');
      await fireEvent.changeText(screen.getByTestId('activity-steps-input'), '6500');
      await fireEvent.changeText(screen.getByTestId('activity-distance-input'), '4.9');
      await fireEvent.changeText(screen.getByTestId('activity-calories-input'), '280');
      await fireEvent.changeText(screen.getByTestId('activity-minutes-input'), '42');
      await fireEvent.press(screen.getByTestId('activity-submit-button'));

      await waitFor(() => expect(navigation.goBack).toHaveBeenCalledTimes(1));
      expect(notifyActivitiesSpy).toHaveBeenCalledTimes(1);

      const stored = await value.context!.dailyActivityService.listActivities();
      expect(stored).toHaveLength(1);
      expect(stored[0].steps).toBe(6500);
    });

    it('rejects duplicate date on add without overwriting the existing record', async () => {
      const { value, notifyActivitiesSpy } = await buildTestProviderValue();
      await value.context!.dailyActivityService.createActivity({
        activityDate: '2026-12-23',
        steps: 5000,
        distanceKm: 3.7,
        caloriesBurned: 210,
        activeMinutes: 30,
      });
      const navigation = {
        navigate: jest.fn(),
        goBack: jest.fn(),
      } as unknown as Parameters<typeof AddActivityScreen>[0]['navigation'];

      await render(
        <DatabaseProvider value={value}>
          <AddActivityScreen
            navigation={navigation}
            route={{ key: 'aa_dup', name: 'AddActivity', params: undefined }}
          />
        </DatabaseProvider>,
      );

      await fireEvent.changeText(screen.getByTestId('activity-date-input'), '2026-12-23');
      await fireEvent.changeText(screen.getByTestId('activity-steps-input'), '9999');
      await fireEvent.changeText(screen.getByTestId('activity-distance-input'), '7.5');
      await fireEvent.changeText(screen.getByTestId('activity-calories-input'), '420');
      await fireEvent.changeText(screen.getByTestId('activity-minutes-input'), '60');
      await fireEvent.press(screen.getByTestId('activity-submit-button'));

      expect(
        await screen.findByText(
          'An activity record already exists for 2026-12-23. Edit the existing entry instead of overwriting it.',
        ),
      ).toBeTruthy();
      expect(notifyActivitiesSpy).not.toHaveBeenCalled();
      expect(navigation.goBack).not.toHaveBeenCalled();

      const kept = await value.context!.dailyActivityService.getActivityByDate('2026-12-23');
      expect(kept?.steps).toBe(5000);
    });

    it('handles missing activity record on EditActivityScreen', async () => {
      const { value } = await buildTestProviderValue();
      const navigation = {
        navigate: jest.fn(),
        goBack: jest.fn(),
      } as unknown as Parameters<typeof EditActivityScreen>[0]['navigation'];

      await render(
        <DatabaseProvider value={value}>
          <EditActivityScreen
            navigation={navigation}
            route={{ key: 'ae1', name: 'EditActivity', params: { activityId: 'missing' } }}
          />
        </DatabaseProvider>,
      );

      expect(await screen.findByText('Activity record not found')).toBeTruthy();
      await fireEvent.press(screen.getByText('Back to Activity'));
      expect(navigation.goBack).toHaveBeenCalledTimes(1);
    });

    it('updates activity, respects delete cancellation, and deletes after confirmation', async () => {
      const { value, notifyActivitiesSpy } = await buildTestProviderValue();
      const created = await value.context!.dailyActivityService.createActivity({
        id: 'act_edit_1',
        activityDate: '2026-12-23',
        steps: 5200,
        distanceKm: 3.9,
        caloriesBurned: 225,
        activeMinutes: 34,
      });
      const navigation = {
        navigate: jest.fn(),
        goBack: jest.fn(),
      } as unknown as Parameters<typeof EditActivityScreen>[0]['navigation'];

      const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

      await render(
        <DatabaseProvider value={value}>
          <EditActivityScreen
            navigation={navigation}
            route={{ key: 'ae2', name: 'EditActivity', params: { activityId: created.id } }}
          />
        </DatabaseProvider>,
      );

      expect(await screen.findByDisplayValue('5200')).toBeTruthy();
      await fireEvent.changeText(screen.getByTestId('activity-steps-input'), '7400');
      await fireEvent.press(screen.getByTestId('activity-submit-button'));

      await waitFor(() => expect(navigation.goBack).toHaveBeenCalledTimes(1));
      expect(notifyActivitiesSpy).toHaveBeenCalledTimes(1);

      const updated = await value.context!.dailyActivityService.getActivityById(created.id);
      expect(updated?.steps).toBe(7400);

      // Delete cancellation keeps the record intact
      await fireEvent.press(screen.getByTestId('activity-delete-button'));
      expect(alertSpy).toHaveBeenCalledTimes(1);
      const cancelButtons = alertSpy.mock.calls[0][2];
      const cancelButton = cancelButtons?.find((button) => button.text === 'Cancel');
      cancelButton?.onPress?.();
      expect(await value.context!.dailyActivityService.getActivityById(created.id)).not.toBeNull();

      // Confirm delete removes the record and notifies listeners
      await fireEvent.press(screen.getByTestId('activity-delete-button'));
      expect(alertSpy).toHaveBeenCalledTimes(2);
      const deleteButtons = alertSpy.mock.calls[1][2];
      const deleteButton = deleteButtons?.find((button) => button.text === 'Delete');
      await act(async () => {
        deleteButton?.onPress?.();
      });

      await waitFor(async () => {
        expect(await value.context!.dailyActivityService.getActivityById(created.id)).toBeNull();
      });
      expect(notifyActivitiesSpy).toHaveBeenCalledTimes(2);
    });
  });

  describe('DashboardScreen activity integration', () => {
    it('shows honest empty state for today activity and opens Activity tab', async () => {
      const { value } = await buildTestProviderValue();
      const onOpenActivity = jest.fn();

      await render(
        <DatabaseProvider value={value}>
          <DashboardScreen databaseState={value.state} onOpenActivity={onOpenActivity} />
        </DatabaseProvider>,
      );

      expect(await screen.findByTestId('dashboard-activity-empty')).toBeTruthy();
      expect(screen.getByText('No activity logged for today')).toBeTruthy();

      await fireEvent.press(screen.getByTestId('dashboard-open-activity-button'));
      expect(onOpenActivity).toHaveBeenCalledTimes(1);
    });

    it('renders persisted today activity and refreshes when activitiesRevision changes', async () => {
      const today = formatLocalIsoDate();
      const { value } = await buildTestProviderValue();

      const { rerender } = await render(
        <DatabaseProvider value={value}>
          <DashboardScreen databaseState={value.state} />
        </DatabaseProvider>,
      );

      expect(await screen.findByTestId('dashboard-activity-empty')).toBeTruthy();

      await value.context!.dailyActivityService.createActivity({
        activityDate: today,
        steps: 9300,
        distanceKm: 6.9,
        caloriesBurned: 410,
        activeMinutes: 62,
      });

      const nextValue: DatabaseContextValue = {
        ...value,
        activitiesRevision: 1,
      };

      await rerender(
        <DatabaseProvider value={nextValue}>
          <DashboardScreen databaseState={nextValue.state} />
        </DatabaseProvider>,
      );

      expect(await screen.findByTestId('dashboard-today-activity-card')).toBeTruthy();
      expect(within(screen.getByTestId('dashboard-today-steps')).getByText('9,300')).toBeTruthy();
      expect(
        within(screen.getByTestId('dashboard-today-distance')).getByText('6.9 km'),
      ).toBeTruthy();
      expect(
        within(screen.getByTestId('dashboard-today-calories')).getByText('410 kcal'),
      ).toBeTruthy();
      expect(
        within(screen.getByTestId('dashboard-today-active-minutes')).getByText('62 min'),
      ).toBeTruthy();
    });
  });
});
