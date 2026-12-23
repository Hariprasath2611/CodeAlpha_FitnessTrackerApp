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
import { useDailyActivities } from '../hooks/useDailyActivities';
import { useWorkouts } from '../hooks/useWorkouts';
import type { DatabaseState } from '../types/database';
import type { Workout } from '../types/workout';
import {
  formatActiveMinutes,
  formatDistanceKm,
  formatSteps,
  getActivityForDate,
} from '../utils/activitySummary';
import { buildFitnessAnalyticsSnapshot } from '../utils/analyticsRange';
import { formatLocalIsoDate } from '../utils/date';
import { computeWorkoutSummary, formatCalories, formatDuration } from '../utils/workoutSummary';

interface DashboardScreenProps {
  readonly databaseState: DatabaseState;
  readonly onOpenWorkouts?: () => void;
  readonly onAddWorkout?: () => void;
  readonly onSelectWorkout?: (workout: Workout) => void;
  readonly onOpenActivity?: () => void;
  readonly onAddActivity?: () => void;
  readonly onOpenProgress?: () => void;
}

export function DashboardScreen({
  databaseState,
  onOpenWorkouts,
  onAddWorkout,
  onSelectWorkout,
  onOpenActivity,
  onAddActivity,
  onOpenProgress,
}: DashboardScreenProps) {
  const {
    workouts,
    loading: workoutsLoading,
    refreshing: workoutsRefreshing,
    error: workoutsError,
    reload: reloadWorkouts,
    refresh: refreshWorkouts,
  } = useWorkouts();
  const {
    activities,
    loading: activitiesLoading,
    refreshing: activitiesRefreshing,
    error: activitiesError,
    reload: reloadActivities,
    refresh: refreshActivities,
  } = useDailyActivities();

  const summary = useMemo(() => computeWorkoutSummary(workouts), [workouts]);
  const todayDate = formatLocalIsoDate();
  const todayActivity = useMemo(
    () => getActivityForDate(activities, todayDate),
    [activities, todayDate],
  );
  const weeklySnapshot = useMemo(
    () =>
      buildFitnessAnalyticsSnapshot({
        period: '7d',
        workouts,
        activities,
        referenceDate: todayDate,
      }),
    [activities, todayDate, workouts],
  );
  const schemaLabel =
    databaseState.schemaVersion !== null ? `v${databaseState.schemaVersion}` : 'Pending';

  const handleRefresh = (): void => {
    void Promise.all([refreshWorkouts(), refreshActivities()]);
  };

  if (workoutsLoading && workouts.length === 0) {
    return <LoadingState message="Loading workout summary..." />;
  }

  if (workoutsError && workouts.length === 0) {
    return (
      <ErrorState
        title="Could not load summary"
        message={workoutsError}
        onRetry={() => {
          void reloadWorkouts();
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
            refreshing={workoutsRefreshing || activitiesRefreshing}
            onRefresh={handleRefresh}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        }
      >
        <View style={styles.header}>
          <Text style={styles.eyebrow}>Day 14 — Progress & Analytics</Text>
          <Text style={styles.title}>{APP_CONFIG.name}</Text>
          <Text style={styles.subtitle}>
            All metrics reflect only records persisted in local SQLite storage.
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
            <Text style={styles.sectionTitle}>Today&apos;s Activity</Text>
            {onOpenActivity ? (
              <Pressable
                onPress={onOpenActivity}
                accessibilityRole="button"
                accessibilityLabel="Open Activity tab"
                testID="dashboard-open-activity-button"
              >
                <Text style={styles.sectionLink}>Open Activity</Text>
              </Pressable>
            ) : null}
          </View>

          {activitiesError ? (
            <View style={styles.inlineError} accessibilityRole="alert">
              <Text style={styles.inlineErrorText}>{activitiesError}</Text>
              <Pressable
                onPress={() => {
                  void reloadActivities();
                }}
                accessibilityRole="button"
              >
                <Text style={styles.inlineRetryText}>Retry</Text>
              </Pressable>
            </View>
          ) : activitiesLoading && activities.length === 0 ? (
            <View style={styles.activityEmptyCard}>
              <Text style={styles.activityEmptyText}>Loading today&apos;s activity...</Text>
            </View>
          ) : todayActivity ? (
            <View style={styles.activityCard} testID="dashboard-today-activity-card">
              <View style={styles.activityGrid}>
                <View style={styles.activityMetric} testID="dashboard-today-steps">
                  <Text style={styles.activityValue}>{formatSteps(todayActivity.steps)}</Text>
                  <Text style={styles.statLabel}>Steps</Text>
                </View>
                <View style={styles.activityMetric} testID="dashboard-today-distance">
                  <Text style={styles.activityValue}>
                    {formatDistanceKm(todayActivity.distanceKm)}
                  </Text>
                  <Text style={styles.statLabel}>Distance</Text>
                </View>
                <View style={styles.activityMetric} testID="dashboard-today-calories">
                  <Text style={styles.activityValue}>
                    {formatCalories(todayActivity.caloriesBurned)}
                  </Text>
                  <Text style={styles.statLabel}>Calories</Text>
                </View>
                <View style={styles.activityMetric} testID="dashboard-today-active-minutes">
                  <Text style={styles.activityValue}>
                    {formatActiveMinutes(todayActivity.activeMinutes)}
                  </Text>
                  <Text style={styles.statLabel}>Active</Text>
                </View>
              </View>
            </View>
          ) : (
            <View style={styles.activityEmptyCard} testID="dashboard-activity-empty">
              <Text style={styles.activityEmptyTitle}>No activity logged for today</Text>
              <Text style={styles.activityEmptyText}>
                Record today&apos;s steps, distance, calories, and active minutes manually.
              </Text>
              {onAddActivity ? (
                <Pressable
                  style={({ pressed }) => [
                    styles.secondaryButton,
                    pressed && styles.buttonPressed,
                  ]}
                  onPress={onAddActivity}
                  accessibilityRole="button"
                  accessibilityLabel="Log today's activity"
                  testID="dashboard-add-activity-button"
                >
                  <Text style={styles.secondaryButtonText}>Log Activity</Text>
                </Pressable>
              ) : null}
            </View>
          )}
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

        <View style={styles.section} testID="dashboard-progress-overview">
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Progress Overview (7D)</Text>
            {onOpenProgress ? (
              <Pressable
                onPress={onOpenProgress}
                accessibilityRole="button"
                accessibilityLabel="View full analytics"
                testID="dashboard-open-progress-button"
              >
                <Text style={styles.sectionLink}>View Analytics</Text>
              </Pressable>
            ) : null}
          </View>
          <View style={styles.activityCard}>
            <View style={styles.activityGrid}>
              <View style={styles.activityMetric} testID="dashboard-7d-workouts">
                <Text style={styles.activityValue}>
                  {weeklySnapshot.workouts.totalWorkouts}
                </Text>
                <Text style={styles.statLabel}>7D Workouts</Text>
              </View>
              <View style={styles.activityMetric} testID="dashboard-7d-duration">
                <Text style={styles.activityValue}>
                  {formatDuration(weeklySnapshot.workouts.totalDurationMinutes)}
                </Text>
                <Text style={styles.statLabel}>7D Duration</Text>
              </View>
              <View style={styles.activityMetric} testID="dashboard-7d-avg-steps">
                <Text style={styles.activityValue}>
                  {weeklySnapshot.activity.averageDailySteps !== null
                    ? formatSteps(weeklySnapshot.activity.averageDailySteps)
                    : '—'}
                </Text>
                <Text style={styles.statLabel}>Avg Steps</Text>
              </View>
            </View>
            <Text style={styles.progressMetaNote}>
              {weeklySnapshot.activity.recordedDays} of 7 days with activity logged
              {weeklySnapshot.workouts.workoutsPerWeek !== null
                ? ` · ${weeklySnapshot.workouts.workoutsPerWeek} workouts/wk`
                : ''}
            </Text>
          </View>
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
            <Text style={styles.statusValue}>Not connected (manual)</Text>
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
  activityCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
  },
  activityGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  activityMetric: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  activityValue: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'center',
  },
  activityEmptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.md,
    alignItems: 'center',
    gap: SPACING.xs,
  },
  activityEmptyTitle: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '600',
    color: COLORS.text,
  },
  activityEmptyText: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  secondaryButton: {
    marginTop: SPACING.xs,
    paddingVertical: SPACING.xs + 2,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  secondaryButtonText: {
    fontSize: FONT_SIZE.xs,
    fontWeight: '600',
    color: COLORS.primary,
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
  progressMetaNote: {
    marginTop: SPACING.sm,
    fontSize: 11,
    color: COLORS.textMuted,
    textAlign: 'center',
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
