import { useCallback, useEffect, useState } from 'react';
import {
  getDatabaseContext,
  type FitnessDatabaseContext,
} from '../services/databaseService';
import type { DatabaseState } from '../types/database';
import { getErrorMessage } from '../utils/errors';

export interface UseDatabaseResult {
  readonly state: DatabaseState;
  readonly context: FitnessDatabaseContext | null;
  readonly retry: () => void;
}

export function useDatabase(): UseDatabaseResult {
  const [attempt, setAttempt] = useState(0);
  const [context, setContext] = useState<FitnessDatabaseContext | null>(null);
  const [state, setState] = useState<DatabaseState>({
    status: 'initializing',
    schemaVersion: null,
    error: null,
  });

  const retry = useCallback(() => {
    setAttempt((current) => current + 1);
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function bootstrap(): Promise<void> {
      setState({
        status: 'initializing',
        schemaVersion: null,
        error: null,
      });

      try {
        const initialized = await getDatabaseContext();
        if (!isMounted) {
          return;
        }
        setContext(initialized);
        setState({
          status: 'ready',
          schemaVersion: initialized.connection.migrationResult.currentVersion,
          error: null,
        });
      } catch (error) {
        if (!isMounted) {
          return;
        }
        setContext(null);
        setState({
          status: 'error',
          schemaVersion: null,
          error: getErrorMessage(error, 'Failed to initialize local SQLite database.'),
        });
      }
    }

    void bootstrap();

    return () => {
      isMounted = false;
    };
  }, [attempt]);

  return { state, context, retry };
}
