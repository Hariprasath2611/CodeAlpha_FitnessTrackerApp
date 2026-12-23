import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { EmptyState } from '../components/EmptyState';
import { ErrorState } from '../components/ErrorState';
import { LoadingState } from '../components/LoadingState';
import { ScreenContainer } from '../components/ScreenContainer';
import { WorkoutCard } from '../components/WorkoutCard';
import { COLORS, FONT_SIZE, RADIUS, SPACING } from '../constants/theme';
import { useWorkouts } from '../hooks/useWorkouts';
import type { WorkoutStackParamList } from '../navigation/types';
import type { Workout } from '../types/workout';

type WorkoutsScreenProps = NativeStackScreenProps<WorkoutStackParamList, 'WorkoutHistory'>;

export function WorkoutsScreen({ navigation }: WorkoutsScreenProps) {
  const { workouts, loading, refreshing, error, reload, refresh } = useWorkouts();

  const handleOpenAdd = (): void => {
    navigation.navigate('AddWorkout');
  };

  const handleSelectWorkout = (workout: Workout): void => {
    navigation.navigate('EditWorkout', { workoutId: workout.id });
  };

  if (loading && workouts.length === 0) {
    return <LoadingState message="Loading workout history..." />;
  }

  if (error && workouts.length === 0) {
    return (
      <ErrorState
        title="Could not load workouts"
        message={error}
        onRetry={() => {
          void reload();
        }}
        retryLabel="Retry"
      />
    );
  }

  return (
    <ScreenContainer style={styles.container}>
      <View style={styles.topBar}>
        <Text style={styles.countText}>
          {workouts.length === 1 ? '1 workout' : `${workouts.length} workouts`}
        </Text>
        <Pressable
          style={({ pressed }) => [styles.addButton, pressed && styles.addButtonPressed]}
          onPress={handleOpenAdd}
          accessibilityRole="button"
          accessibilityLabel="Add workout"
          testID="add-workout-button"
        >
          <Ionicons name="add" size={18} color={COLORS.surface} />
          <Text style={styles.addButtonText}>Add Workout</Text>
        </Pressable>
      </View>

      {error ? (
        <View style={styles.inlineError} accessibilityRole="alert">
          <Text style={styles.inlineErrorText}>{error}</Text>
          <Pressable
            onPress={() => {
              void reload();
            }}
            accessibilityRole="button"
          >
            <Text style={styles.inlineRetryText}>Retry</Text>
          </Pressable>
        </View>
      ) : null}

      <FlatList
        data={workouts}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <WorkoutCard workout={item} onPress={handleSelectWorkout} />
        )}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        contentContainerStyle={
          workouts.length === 0 ? styles.emptyListContent : styles.listContent
        }
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              void refresh();
            }}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        }
        ListEmptyComponent={
          <EmptyState
            icon="barbell-outline"
            title="No workouts logged yet"
            description="Tap Add Workout to record your first session in local SQLite storage."
          />
        }
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: SPACING.md,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.md,
  },
  countText: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.md,
  },
  addButtonPressed: {
    opacity: 0.85,
  },
  addButtonText: {
    color: COLORS.surface,
    fontSize: FONT_SIZE.sm,
    fontWeight: '600',
  },
  inlineError: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.errorSurface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.error,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    gap: SPACING.sm,
  },
  inlineErrorText: {
    flex: 1,
    fontSize: FONT_SIZE.xs,
    color: COLORS.error,
  },
  inlineRetryText: {
    fontSize: FONT_SIZE.xs,
    fontWeight: '700',
    color: COLORS.error,
  },
  listContent: {
    paddingBottom: SPACING.xl,
  },
  emptyListContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingBottom: SPACING.xl,
  },
  separator: {
    height: SPACING.sm,
  },
});
