import React, { useMemo } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { EmptyState } from '../components/EmptyState';
import { ErrorState } from '../components/ErrorState';
import { LoadingState } from '../components/LoadingState';
import { ScreenContainer } from '../components/ScreenContainer';
import { WorkoutCard } from '../components/WorkoutCard';
import { APP_CONFIG } from '../constants/app';
import { COLORS, FONT_SIZE, RADIUS, SPACING } from '../constants/theme';
import { useWorkouts } from '../hooks/useWorkouts';
import type { DatabaseState } from '../types/database';
import type { Workout } from '../types/workout';
import { computeWorkoutSummary, formatCalories, formatDuration } from '../utils/workoutSummary';

interface DashboardScreenProps {
  readonly databaseState: DatabaseState;
  readonly onOpenWorkouts?: () => void;
  readonly onAddWorkout?: () => void;
  readonly onSelectWorkout?: (workout: Workout) => void;
}

export function DashboardScreen({
  databaseState,
  onOpenWorkouts,
  onAddWorkout,
  onSelectWorkout,
}: DashboardScreenProps) {
  const { workouts, loading, refreshing, error, reload, refresh } = useWorkouts();
  const summary = useMemo(() => computeWorkoutSummary(workouts), [workouts]);
  const schemaLabel =
    databaseState.schemaVersion !== null ? `v${databaseState.schemaVersion}` : 'Pending';

  if (loading && workouts.length === 0) {
    return <LoadingState message="Loading workout summary..." />;
  }

  if (error && workouts.length === 0) {
    return (
      <ErrorState
        title="Could not load summary"
        message={error}
        onRetry={() => {
          void reload();
        }}
        retryLabel="Retry"
      />
    );
  }

  return (
    <ScreenContainer>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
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
      >
        <View style={styles.header}>
          <Text style={styles.eyebrow}>Day 12 — Workout Management</Text>
          <Text style={styles.title}>{APP_CONFIG.name}</Text>
          <Text style={styles.subtitle}>
            Summary metrics reflect only workouts persisted in local SQLite storage.
          </Text>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statCard} testID="stat-total-workouts">
            <Text style={styles.statValue}>{summary.totalWorkouts}</Text>
            <Text style={styles.statLabel}>Workouts</Text>
          </View>
          <View style={styles.statCard} testID="stat-total-duration">
            <Text style={styles.statValue}>{formatDuration(summary.totalDurationMinutes)}</Text>
            <Text style={styles.statLabel}>Total Time</Text>
          </View>
          <View style={styles.statCard} testID="stat-total-calories">
            <Text style={styles.statValue}>{formatCalories(summary.totalCaloriesBurned)}</Text>
            <Text style={styles.statLabel}>Burned</Text>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Latest Workout</Text>
            {onOpenWorkouts ? (
              <Pressable onPress={onOpenWorkouts} accessibilityRole="button">
                <Text style={styles.sectionLink}>View All</Text>
              </Pressable>
            ) : null}
          </View>

          {summary.mostRecentWorkout ? (
            <WorkoutCard
              workout={summary.mostRecentWorkout}
              onPress={(item) => onSelectWorkout?.(item)}
            />
          ) : (
            <EmptyState
              icon="barbell-outline"
              title="No workouts stored yet"
              description="Log your first workout to populate your dashboard with real metrics."
            />
          )}

          {onAddWorkout ? (
            <Pressable
              style={({ pressed }) => [styles.primaryButton, pressed && styles.buttonPressed]}
              onPress={onAddWorkout}
              accessibilityRole="button"
              accessibilityLabel="Add workout"
              testID="dashboard-add-workout-button"
            >
              <Ionicons name="add-circle-outline" size={18} color={COLORS.surface} />
              <Text style={styles.primaryButtonText}>Log Workout</Text>
            </Pressable>
          ) : null}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>System Status</Text>
          <View style={styles.statusRow}>
            <Text style={styles.statusLabel}>SQLite Engine</Text>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>
                {databaseState.status === 'ready' ? 'Ready' : databaseState.status}
              </Text>
            </View>
          </View>
          <View style={styles.divider} />
          <View style={styles.statusRow}>
            <Text style={styles.statusLabel}>Schema Version</Text>
            <Text style={styles.statusValue}>{schemaLabel}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.statusRow}>
            <Text style={styles.statusLabel}>Daily Activity Sensors</Text>
            <Text style={styles.statusValue}>Not connected</Text>
          </View>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    gap: SPACING.lg,
    paddingBottom: SPACING.xl,
  },
  header: {
    gap: SPACING.xs,
  },
  eyebrow: {
    fontSize: FONT_SIZE.xs,
    fontWeight: '600',
    color: COLORS.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  title: {
    fontSize: FONT_SIZE.xxl,
    fontWeight: '700',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: FONT_SIZE.sm,
    lineHeight: 20,
    color: COLORS.textSecondary,
  },
  statsRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.sm,
    alignItems: 'center',
    gap: 2,
  },
  statValue: {
    fontSize: FONT_SIZE.md,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'center',
  },
  statLabel: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
  section: {
    gap: SPACING.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: FONT_SIZE.md,
    fontWeight: '600',
    color: COLORS.text,
  },
  sectionLink: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '600',
    color: COLORS.primary,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.xs,
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    paddingVertical: SPACING.md,
    marginTop: SPACING.xs,
  },
  buttonPressed: {
    opacity: 0.85,
  },
  primaryButtonText: {
    color: COLORS.surface,
    fontSize: FONT_SIZE.sm,
    fontWeight: '600',
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.lg,
    gap: SPACING.sm,
  },
  cardTitle: {
    fontSize: FONT_SIZE.md,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.xs,
  },
  statusLabel: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.textSecondary,
  },
  statusValue: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '600',
    color: COLORS.text,
  },
  badge: {
    backgroundColor: COLORS.successSurface,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.full,
  },
  badgeText: {
    fontSize: FONT_SIZE.xs,
    fontWeight: '600',
    color: COLORS.success,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
  },
});
