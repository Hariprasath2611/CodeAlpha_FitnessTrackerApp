import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { useDatabase } from '../hooks/useDatabase';
import type { FitnessDatabaseContext } from '../services/databaseService';
import type { DatabaseState } from '../types/database';

export interface DatabaseContextValue {
  readonly state: DatabaseState;
  readonly context: FitnessDatabaseContext | null;
  readonly retry: () => void;
  readonly workoutsRevision: number;
  readonly notifyWorkoutsChanged: () => void;
  readonly activitiesRevision: number;
  readonly notifyActivitiesChanged: () => void;
  readonly goalsRevision: number;
  readonly notifyGoalsChanged: () => void;
}

const DatabaseContext = createContext<DatabaseContextValue | null>(null);

interface DatabaseProviderProps {
  readonly children: React.ReactNode;
  /** Optional override used in tests to inject an isolated database context. */
  readonly value?: DatabaseContextValue;
}

export function DatabaseProvider({ children, value }: DatabaseProviderProps) {
  const database = useDatabase();
  const [workoutsRevision, setWorkoutsRevision] = useState(0);
  const [activitiesRevision, setActivitiesRevision] = useState(0);
  const [goalsRevision, setGoalsRevision] = useState(0);

  const notifyWorkoutsChanged = useCallback(() => {
    setWorkoutsRevision((current) => current + 1);
  }, []);

  const notifyActivitiesChanged = useCallback(() => {
    setActivitiesRevision((current) => current + 1);
  }, []);

  const notifyGoalsChanged = useCallback(() => {
    setGoalsRevision((current) => current + 1);
  }, []);

  const providedValue = useMemo<DatabaseContextValue>(
    () =>
      value ?? {
        state: database.state,
        context: database.context,
        retry: database.retry,
        workoutsRevision,
        notifyWorkoutsChanged,
        activitiesRevision,
        notifyActivitiesChanged,
        goalsRevision,
        notifyGoalsChanged,
      },
    [
      activitiesRevision,
      database.context,
      database.retry,
      database.state,
      goalsRevision,
      notifyActivitiesChanged,
      notifyGoalsChanged,
      notifyWorkoutsChanged,
      value,
      workoutsRevision,
    ],
  );

  return <DatabaseContext.Provider value={providedValue}>{children}</DatabaseContext.Provider>;
}

export function useDatabaseContext(): DatabaseContextValue {
  const value = useContext(DatabaseContext);
  if (!value) {
    throw new Error('useDatabaseContext must be used within a DatabaseProvider.');
  }
  return value;
}
