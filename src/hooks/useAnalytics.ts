import { useCallback, useEffect, useMemo, useState } from 'react';
import { useDatabaseContext } from '../context/DatabaseContext';
import { AnalyticsService } from '../services/analyticsService';
import type {
  AnalyticsDateRange,
  AnalyticsPeriodKey,
  FitnessAnalyticsSnapshot,
} from '../types/analytics';
import type { DailyActivity } from '../types/activity';
import type { Workout } from '../types/workout';
import { buildFitnessAnalyticsSnapshot } from '../utils/analyticsRange';

export interface UseAnalyticsOptions {
  readonly period: AnalyticsPeriodKey;
  readonly customRange?: AnalyticsDateRange | null;
}

export interface UseAnalyticsResult {
  readonly snapshot: FitnessAnalyticsSnapshot;
  readonly loading: boolean;
  readonly refreshing: boolean;
  readonly workoutsError: string | null;
  readonly activitiesError: string | null;
  readonly reload: () => Promise<void>;
  readonly refresh: () => Promise<void>;
}

export function useAnalytics({
  period,
  customRange = null,
}: UseAnalyticsOptions): UseAnalyticsResult {
  const { context, workoutsRevision, activitiesRevision } = useDatabaseContext();
  const [workouts, setWorkouts] = useState<readonly Workout[]>([]);
  const [activities, setActivities] = useState<readonly DailyActivity[]>([]);
  const [workoutsError, setWorkoutsError] = useState<string | null>(null);
  const [activitiesError, setActivitiesError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const analyticsService = useMemo(() => {
    if (!context) {
      return null;
    }
    return new AnalyticsService(context.workoutService, context.dailyActivityService);
  }, [context]);

  const fetchSources = useCallback(
    async (mode: 'load' | 'refresh'): Promise<void> => {
      if (!analyticsService) {
        setWorkouts([]);
        setActivities([]);
        setWorkoutsError('Database is not initialized.');
        setActivitiesError('Database is not initialized.');
        setLoading(false);
        setRefreshing(false);
        return;
      }

      if (mode === 'refresh') {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const result = await analyticsService.loadAnalyticsSources();
      setWorkouts(result.workouts);
      setActivities(result.activities);
      setWorkoutsError(result.workoutsError);
      setActivitiesError(result.activitiesError);
      setLoading(false);
      setRefreshing(false);
    },
    [analyticsService],
  );

  useEffect(() => {
    let active = true;

    async function load(): Promise<void> {
      if (!analyticsService) {
        if (active) {
          setWorkouts([]);
          setActivities([]);
          setWorkoutsError('Database is not initialized.');
          setActivitiesError('Database is not initialized.');
          setLoading(false);
        }
        return;
      }

      setLoading(true);
      const result = await analyticsService.loadAnalyticsSources();
      if (!active) {
        return;
      }

      setWorkouts(result.workouts);
      setActivities(result.activities);
      setWorkoutsError(result.workoutsError);
      setActivitiesError(result.activitiesError);
      setLoading(false);
    }

    void load();

    return () => {
      active = false;
    };
  }, [analyticsService, workoutsRevision, activitiesRevision]);

  const snapshot = useMemo(
    () =>
      buildFitnessAnalyticsSnapshot({
        period,
        workouts,
        activities,
        customRange,
      }),
    [activities, customRange, period, workouts],
  );

  const reload = useCallback(() => fetchSources('load'), [fetchSources]);
  const refresh = useCallback(() => fetchSources('refresh'), [fetchSources]);

  return {
    snapshot,
    loading,
    refreshing,
    workoutsError,
    activitiesError,
    reload,
    refresh,
  };
}
