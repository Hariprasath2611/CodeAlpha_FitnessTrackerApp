import { useCallback, useEffect, useState } from 'react';
import { useDatabaseContext } from '../context/DatabaseContext';
import type { Workout } from '../types/workout';
import { getErrorMessage } from '../utils/errors';

export interface UseWorkoutsResult {
  readonly workouts: readonly Workout[];
  readonly loading: boolean;
  readonly refreshing: boolean;
  readonly error: string | null;
  readonly reload: () => Promise<void>;
  readonly refresh: () => Promise<void>;
}

export function useWorkouts(): UseWorkoutsResult {
  const { context, workoutsRevision } = useDatabaseContext();
  const [workouts, setWorkouts] = useState<readonly Workout[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchWorkouts = useCallback(
    async (mode: 'load' | 'refresh') => {
      if (!context) {
        setWorkouts([]);
        setLoading(false);
        setRefreshing(false);
        setError('Database is not initialized.');
        return;
      }

      if (mode === 'refresh') {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      try {
        const items = await context.workoutService.listWorkouts();
        setWorkouts(items);
      } catch (err) {
        setError(getErrorMessage(err, 'Failed to load workouts from local database.'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [context],
  );

  useEffect(() => {
    let active = true;

    async function loadOnChange(): Promise<void> {
      if (!context) {
        if (active) {
          setWorkouts([]);
          setLoading(false);
          setError('Database is not initialized.');
        }
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const items = await context.workoutService.listWorkouts();
        if (active) {
          setWorkouts(items);
        }
      } catch (err) {
        if (active) {
          setError(getErrorMessage(err, 'Failed to load workouts from local database.'));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadOnChange();

    return () => {
      active = false;
    };
  }, [context, workoutsRevision]);

  const reload = useCallback(() => fetchWorkouts('load'), [fetchWorkouts]);
  const refresh = useCallback(() => fetchWorkouts('refresh'), [fetchWorkouts]);

  return { workouts, loading, refreshing, error, reload, refresh };
}
