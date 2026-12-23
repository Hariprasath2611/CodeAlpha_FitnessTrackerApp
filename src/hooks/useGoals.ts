import { useCallback, useEffect, useMemo, useState } from 'react';
import { DEFAULT_FITNESS_GOALS, GOAL_ROW_ID } from '../constants/goals';
import { useDatabaseContext } from '../context/DatabaseContext';
import type { DailyActivity } from '../types/activity';
import type { FitnessGoals, FitnessGoalsProgressSummary } from '../types/goals';
import type { Workout } from '../types/workout';
import { formatLocalIsoDate } from '../utils/date';
import { getErrorMessage } from '../utils/errors';
import { computeFitnessGoalsProgress } from '../utils/goalProgress';

export interface UseGoalsResult {
  readonly goals: FitnessGoals;
  readonly isDefault: boolean;
  readonly progress: FitnessGoalsProgressSummary;
  readonly loading: boolean;
  readonly error: string | null;
  readonly reload: () => Promise<void>;
}

function makeFallbackGoals(): FitnessGoals {
  return {
    id: GOAL_ROW_ID,
    dailySteps: DEFAULT_FITNESS_GOALS.dailySteps,
    dailyActiveMinutes: DEFAULT_FITNESS_GOALS.dailyActiveMinutes,
    weeklyWorkouts: DEFAULT_FITNESS_GOALS.weeklyWorkouts,
    updatedAt: '',
  };
}

export function useGoals(): UseGoalsResult {
  const { context, goalsRevision, workoutsRevision, activitiesRevision } = useDatabaseContext();
  const [goals, setGoals] = useState<FitnessGoals>(makeFallbackGoals);
  const [isDefault, setIsDefault] = useState(true);
  const [workouts, setWorkouts] = useState<readonly Workout[]>([]);
  const [activities, setActivities] = useState<readonly DailyActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async (): Promise<void> => {
    if (!context) {
      setLoading(false);
      setError('Database is not initialized.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const [goalResult, workoutItems, activityItems] = await Promise.all([
        context.goalService.getGoals(),
        context.workoutService.listWorkouts(),
        context.dailyActivityService.listActivities(),
      ]);
      setGoals(goalResult.goals);
      setIsDefault(goalResult.isDefault);
      setWorkouts(workoutItems);
      setActivities(activityItems);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load fitness goals.'));
    } finally {
      setLoading(false);
    }
  }, [context]);

  useEffect(() => {
    let active = true;

    async function fetchGoals(): Promise<void> {
      if (!context) {
        if (active) {
          setLoading(false);
          setError('Database is not initialized.');
        }
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const [goalResult, workoutItems, activityItems] = await Promise.all([
          context.goalService.getGoals(),
          context.workoutService.listWorkouts(),
          context.dailyActivityService.listActivities(),
        ]);
        if (!active) {
          return;
        }
        setGoals(goalResult.goals);
        setIsDefault(goalResult.isDefault);
        setWorkouts(workoutItems);
        setActivities(activityItems);
      } catch (err) {
        if (active) {
          setError(getErrorMessage(err, 'Failed to load fitness goals.'));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void fetchGoals();

    return () => {
      active = false;
    };
  }, [context, goalsRevision, workoutsRevision, activitiesRevision]);

  const progress = useMemo(
    () =>
      computeFitnessGoalsProgress({
        goals,
        workouts,
        activities,
        referenceDate: formatLocalIsoDate(),
      }),
    [activities, goals, workouts],
  );

  return { goals, isDefault, progress, loading, error, reload: loadAll };
}
