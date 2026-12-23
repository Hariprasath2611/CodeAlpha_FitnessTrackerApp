import React, { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AnalyticsBarChart } from '../components/AnalyticsBarChart';
import { ComparisonRow } from '../components/ComparisonRow';
import { EmptyState } from '../components/EmptyState';
import { ErrorState } from '../components/ErrorState';
import { LoadingState } from '../components/LoadingState';
import { PeriodSelector } from '../components/PeriodSelector';
import { ScreenContainer } from '../components/ScreenContainer';
import { COLORS, FONT_SIZE, RADIUS, SPACING } from '../constants/theme';
import { useAnalytics } from '../hooks/useAnalytics';
import type { AnalyticsDateRange, AnalyticsPeriodKey } from '../types/analytics';
import {
  formatActiveMinutes,
  formatDistanceKm,
  formatSteps,
} from '../utils/activitySummary';
import { formatCalories, formatDuration } from '../utils/workoutSummary';

interface ProgressScreenProps {
  readonly onAddWorkout?: () => void;
  readonly onAddActivity?: () => void;
}

export function ProgressScreen({ onAddWorkout, onAddActivity }: ProgressScreenProps) {
  const [period, setPeriod] = useState<AnalyticsPeriodKey>('7d');
  const [customRange, setCustomRange] = useState<AnalyticsDateRange | null>(null);

  const { snapshot, loading, refreshing, workoutsError, activitiesError, reload, refresh } =
    useAnalytics({ period, customRange });

  const hasBothErrors = Boolean(workoutsError && activitiesError);
  const hasAnyWorkoutData = snapshot.workouts.totalWorkouts > 0;
  const hasAnyActivityData = snapshot.activity.recordedDays > 0;
  const isCompletelyEmpty = !hasAnyWorkoutData && !hasAnyActivityData;

  const handleSelectPeriod = (nextPeriod: AnalyticsPeriodKey): void => {
    setPeriod(nextPeriod);
    if (nextPeriod === 'custom' && !customRange && snapshot.range) {
      setCustomRange(snapshot.range);
    }
  };

  if (loading && isCompletelyEmpty && !hasBothErrors) {
    return <LoadingState message="Calculating progress analytics..." />;
  }

  if (hasBothErrors) {
    return (
      <ErrorState
        title="Could not load analytics"
        message={`${workoutsError} ${activitiesError}`}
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
          <Text style={styles.title}>Progress & Insights</Text>
          <Text style={styles.subtitle}>
            Analytics are computed strictly from manually saved workouts and daily activity logs.
          </Text>
        </View>

        <PeriodSelector
          selectedPeriod={period}
          activeRange={snapshot.range}
          customRange={customRange}
          onSelectPeriod={handleSelectPeriod}
          onApplyCustomRange={setCustomRange}
        />

        {workoutsError ? (
          <View style={styles.bannerError} accessibilityRole="alert">
            <Text style={styles.bannerErrorText}>Workout data error: {workoutsError}</Text>
            <Pressable
              onPress={() => {
                void reload();
              }}
              accessibilityRole="button"
            >
              <Text style={styles.bannerRetry}>Retry</Text>
            </Pressable>
          </View>
        ) : null}

        {activitiesError ? (
          <View style={styles.bannerError} accessibilityRole="alert">
            <Text style={styles.bannerErrorText}>Activity data error: {activitiesError}</Text>
            <Pressable
              onPress={() => {
                void reload();
              }}
              accessibilityRole="button"
            >
              <Text style={styles.bannerRetry}>Retry</Text>
            </Pressable>
          </View>
        ) : null}

        {isCompletelyEmpty && !workoutsError && !activitiesError ? (
          <View style={styles.emptySection}>
            <EmptyState
              icon="stats-chart-outline"
              title="No records in this period"
              description="Log a workout or daily activity record to generate real analytics and charts."
              footerNote="No demo data is inserted automatically."
            />
            <View style={styles.emptyActions}>
              {onAddWorkout ? (
                <Pressable
                  style={({ pressed }) => [styles.primaryButton, pressed && styles.buttonPressed]}
                  onPress={onAddWorkout}
                  accessibilityRole="button"
                  testID="analytics-add-workout-button"
                >
                  <Text style={styles.primaryButtonText}>Log Workout</Text>
                </Pressable>
              ) : null}
              {onAddActivity ? (
                <Pressable
                  style={({ pressed }) => [styles.secondaryButton, pressed && styles.buttonPressed]}
                  onPress={onAddActivity}
                  accessibilityRole="button"
                  testID="analytics-add-activity-button"
                >
                  <Text style={styles.secondaryButtonText}>Log Activity</Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        ) : null}

        {!workoutsError ? (
          <View style={styles.sectionCard} testID="workout-insights-section">
            <Text style={styles.sectionTitle}>Workout Insights</Text>
            <View style={styles.grid}>
              <View style={styles.metricBox}>
                <Text style={styles.metricValue}>{snapshot.workouts.totalWorkouts}</Text>
                <Text style={styles.metricLabel}>Workouts</Text>
              </View>
              <View style={styles.metricBox}>
                <Text style={styles.metricValue}>
                  {formatDuration(snapshot.workouts.totalDurationMinutes)}
                </Text>
                <Text style={styles.metricLabel}>Total Duration</Text>
              </View>
              <View style={styles.metricBox}>
                <Text style={styles.metricValue}>
                  {formatCalories(snapshot.workouts.totalRecordedCalories)}
                </Text>
                <Text style={styles.metricLabel}>Workout Calories</Text>
              </View>
              <View style={styles.metricBox}>
                <Text style={styles.metricValue}>
                  {snapshot.workouts.averageDurationMinutes !== null
                    ? formatDuration(snapshot.workouts.averageDurationMinutes)
                    : '—'}
                </Text>
                <Text style={styles.metricLabel}>Avg Duration</Text>
              </View>
            </View>
            <Text style={styles.metaNote}>
              Frequency:{' '}
              {snapshot.workouts.workoutsPerWeek !== null
                ? `${snapshot.workouts.workoutsPerWeek} workouts/week`
                : '—'}{' '}
              · Active workout days: {snapshot.workouts.activeWorkoutDays}
              {snapshot.workouts.mostActiveWorkoutDate
                ? ` · Most active: ${snapshot.workouts.mostActiveWorkoutDate}`
                : ''}
            </Text>
          </View>
        ) : null}

        {!activitiesError ? (
          <View style={styles.sectionCard} testID="activity-insights-section">
            <Text style={styles.sectionTitle}>Daily Activity Insights</Text>
            <View style={styles.grid}>
              <View style={styles.metricBox}>
                <Text style={styles.metricValue}>{formatSteps(snapshot.activity.totalSteps)}</Text>
                <Text style={styles.metricLabel}>Total Steps</Text>
              </View>
              <View style={styles.metricBox}>
                <Text style={styles.metricValue}>
                  {snapshot.activity.averageDailySteps !== null
                    ? formatSteps(snapshot.activity.averageDailySteps)
                    : '—'}
                </Text>
                <Text style={styles.metricLabel}>Avg Daily Steps</Text>
              </View>
              <View style={styles.metricBox}>
                <Text style={styles.metricValue}>
                  {formatDistanceKm(snapshot.activity.totalDistanceKm)}
                </Text>
                <Text style={styles.metricLabel}>Total Distance</Text>
              </View>
              <View style={styles.metricBox}>
                <Text style={styles.metricValue}>
                  {snapshot.activity.averageActiveMinutes !== null
                    ? formatActiveMinutes(snapshot.activity.averageActiveMinutes)
                    : '—'}
                </Text>
                <Text style={styles.metricLabel}>Avg Active Min</Text>
              </View>
            </View>
            <Text style={styles.metaNote}>
              Days recorded: {snapshot.activity.recordedDays}
              {snapshot.activity.unrecordedDays !== null && snapshot.activity.unrecordedDays > 0
                ? ` · Missing days: ${snapshot.activity.unrecordedDays} (not counted as zero)`
                : ''}
              {' · '}Activity calories: {formatCalories(snapshot.activity.totalRecordedCalories)}
            </Text>
            <Text style={styles.calorieDisclaimer}>
              Workout calories and daily activity calories are shown separately to avoid
              double-counting.
            </Text>
          </View>
        ) : null}

        {snapshot.comparisons && !workoutsError && !activitiesError ? (
          <View style={styles.sectionCard} testID="progress-comparison-section">
            <Text style={styles.sectionTitle}>Previous Period Comparison</Text>
            <Text style={styles.comparisonRange}>
              vs {snapshot.comparisons.previousRange?.startDate} to{' '}
              {snapshot.comparisons.previousRange?.endDate}
            </Text>
            <ComparisonRow
              label="Workouts"
              metric={snapshot.comparisons.workoutCount}
              formatValue={(value) => String(value)}
            />
            <View style={styles.divider} />
            <ComparisonRow
              label="Workout Duration"
              metric={snapshot.comparisons.workoutDurationMinutes}
              formatValue={formatDuration}
            />
            <View style={styles.divider} />
            <ComparisonRow
              label="Workout Calories"
              metric={snapshot.comparisons.workoutCalories}
              formatValue={formatCalories}
            />
            <View style={styles.divider} />
            <ComparisonRow
              label="Avg Daily Steps"
              metric={snapshot.comparisons.averageDailySteps}
              formatValue={formatSteps}
            />
            <View style={styles.divider} />
            <ComparisonRow
              label="Activity Distance"
              metric={snapshot.comparisons.totalActivityDistanceKm}
              formatValue={formatDistanceKm}
            />
            <View style={styles.divider} />
            <ComparisonRow
              label="Avg Active Min"
              metric={snapshot.comparisons.averageActiveMinutes}
              formatValue={formatActiveMinutes}
            />
          </View>
        ) : null}

        {!workoutsError ? (
          <>
            <AnalyticsBarChart
              title="Workout Duration by Day"
              unitLabel="minutes"
              data={snapshot.charts.workoutDurationByDay}
              accentColor={COLORS.primary}
              formatValue={formatDuration}
              emptyMessage="No workouts recorded in this period."
              testID="chart-workout-duration"
            />
            <AnalyticsBarChart
              title="Workout Frequency by Day"
              unitLabel="sessions"
              data={snapshot.charts.workoutFrequencyByDay}
              accentColor={COLORS.primaryDark}
              formatValue={(value) => (value === 1 ? '1 workout' : `${value} workouts`)}
              emptyMessage="No workouts recorded in this period."
              testID="chart-workout-frequency"
            />
          </>
        ) : null}

        {!activitiesError ? (
          <>
            <AnalyticsBarChart
              title="Daily Steps Over Time"
              unitLabel="steps"
              data={snapshot.charts.dailyStepsByDay}
              accentColor="#0284C7"
              formatValue={formatSteps}
              emptyMessage="No daily activity records in this period."
              testID="chart-daily-steps"
            />
            <AnalyticsBarChart
              title="Daily Distance Over Time"
              unitLabel="km"
              data={snapshot.charts.dailyDistanceByDay}
              accentColor="#0D9488"
              formatValue={formatDistanceKm}
              emptyMessage="No daily activity records in this period."
              testID="chart-daily-distance"
            />
          </>
        ) : null}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    gap: SPACING.lg,
    paddingBottom: SPACING.xxl,
  },
  header: {
    gap: SPACING.xs,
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
  bannerError: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
    backgroundColor: COLORS.errorSurface,
    borderWidth: 1,
    borderColor: COLORS.error,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  bannerErrorText: {
    flex: 1,
    fontSize: FONT_SIZE.xs,
    color: COLORS.error,
  },
  bannerRetry: {
    fontSize: FONT_SIZE.xs,
    fontWeight: '700',
    color: COLORS.error,
  },
  emptySection: {
    gap: SPACING.md,
  },
  emptyActions: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  primaryButton: {
    flex: 1,
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    paddingVertical: SPACING.md,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: COLORS.surface,
    fontSize: FONT_SIZE.sm,
    fontWeight: '600',
  },
  secondaryButton: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.primary,
    paddingVertical: SPACING.md,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: COLORS.primary,
    fontSize: FONT_SIZE.sm,
    fontWeight: '600',
  },
  buttonPressed: {
    opacity: 0.85,
  },
  sectionCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.lg,
    gap: SPACING.sm,
  },
  sectionTitle: {
    fontSize: FONT_SIZE.md,
    fontWeight: '600',
    color: COLORS.text,
  },
  comparisonRange: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textMuted,
    marginBottom: 2,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  metricBox: {
    width: '48%',
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    gap: 2,
  },
  metricValue: {
    fontSize: FONT_SIZE.md,
    fontWeight: '700',
    color: COLORS.text,
  },
  metricLabel: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textMuted,
  },
  metaNote: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
  calorieDisclaimer: {
    fontSize: 11,
    color: COLORS.textMuted,
    lineHeight: 16,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
  },
});
