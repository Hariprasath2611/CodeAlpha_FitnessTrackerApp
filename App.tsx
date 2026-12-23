import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ErrorBoundary, ErrorState, LoadingState } from './src/components';
import { DatabaseProvider, useDatabaseContext } from './src/context';
import { RootNavigator } from './src/navigation';

function AppContent() {
  const { state, retry } = useDatabaseContext();

  if (state.status === 'initializing' || state.status === 'idle') {
    return <LoadingState message="Initializing local fitness database..." />;
  }

  if (state.status === 'error') {
    return (
      <ErrorState
        title="Database Unavailable"
        message={state.error ?? 'Failed to initialize local SQLite storage.'}
        onRetry={retry}
        retryLabel="Retry Initialization"
      />
    );
  }

  return <RootNavigator databaseState={state} />;
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <DatabaseProvider>
          <StatusBar style="dark" />
          <AppContent />
        </DatabaseProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
