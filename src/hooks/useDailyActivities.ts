import { useCallback, useEffect, useState } from 'react';
import { useDatabaseContext } from '../context/DatabaseContext';
import type { DailyActivity } from '../types/activity';
import { getErrorMessage } from '../utils/errors';

export interface UseDailyActivitiesResult {
  readonly activities: readonly DailyActivity[];
  readonly loading: boolean;
  readonly refreshing: boolean;
  readonly error: string | null;
  readonly reload: () => Promise<void>;
  readonly refresh: () => Promise<void>;
}

export function useDailyActivities(): UseDailyActivitiesResult {
  const { context, activitiesRevision } = useDatabaseContext();
  const [activities, setActivities] = useState<readonly DailyActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchActivities = useCallback(
    async (mode: 'load' | 'refresh') => {
      if (!context) {
        setActivities([]);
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
        const items = await context.dailyActivityService.listActivities();
        setActivities(items);
      } catch (err) {
        setError(getErrorMessage(err, 'Failed to load daily activities from local database.'));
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
          setActivities([]);
          setLoading(false);
          setError('Database is not initialized.');
        }
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const items = await context.dailyActivityService.listActivities();
        if (active) {
          setActivities(items);
        }
      } catch (err) {
        if (active) {
          setError(getErrorMessage(err, 'Failed to load daily activities from local database.'));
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
  }, [context, activitiesRevision]);

  const reload = useCallback(() => fetchActivities('load'), [fetchActivities]);
  const refresh = useCallback(() => fetchActivities('refresh'), [fetchActivities]);

  return { activities, loading, refreshing, error, reload, refresh };
}
