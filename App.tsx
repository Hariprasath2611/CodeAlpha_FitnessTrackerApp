import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ErrorBoundary, ErrorState, LoadingState } from './src/components';
import { useDatabase } from './src/hooks';
import { RootNavigator } from './src/navigation';

function AppContent() {
  const { state, retry } = useDatabase();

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
        <StatusBar style="dark" />
        <AppContent />
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
