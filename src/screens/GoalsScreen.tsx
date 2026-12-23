import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ErrorState } from '../components/ErrorState';
import { GoalCard } from '../components/GoalCard';
import { GoalForm } from '../components/GoalForm';
import { LoadingState } from '../components/LoadingState';
import { ScreenContainer } from '../components/ScreenContainer';
import { COLORS, FONT_SIZE, RADIUS, SPACING } from '../constants/theme';
import { useDatabaseContext } from '../context/DatabaseContext';
import { useGoals } from '../hooks/useGoals';
import type { UpdateFitnessGoalsInput } from '../types/goals';
import { formatActiveMinutes, formatSteps } from '../utils/activitySummary';

export function GoalsScreen() {
  const { context, notifyGoalsChanged } = useDatabaseContext();
  const { goals, isDefault, progress, loading, error, reload } = useGoals();
  const [editing, setEditing] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSave = async (input: UpdateFitnessGoalsInput): Promise<void> => {
    if (!context) {
      throw new Error('Database is not initialized.');
    }

    await context.goalService.saveGoals(input);
    notifyGoalsChanged();
    setEditing(false);
    setSavedNotice(true);
  };

  if (loading) {
    return <LoadingState message="Loading fitness goals..." />;
  }

  if (error) {
    return (
      <ErrorState
        title="Could not load goals"
        message={error}
        onRetry={() => {
          void reload();
        }}
        retryLabel="Retry"
      />
    );
  }

  if (editing) {
    return (
      <ScreenContainer>
        <View style={styles.formHeader}>
          <Text style={styles.title}>Edit Fitness Goals</Text>
          <Text style={styles.subtitle}>
            Configure realistic daily and weekly targets stored locally in SQLite.
          </Text>
        </View>
        <GoalForm
          initialGoals={goals}
          onSubmit={handleSave}
          onCancel={() => setEditing(false)}
        />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.title}>Fitness Goals</Text>
          <Text style={styles.subtitle}>
            Progress is calculated strictly from persisted workouts and daily activity records.
          </Text>
        </View>

        {savedNotice ? (
          <View style={styles.successBanner} accessibilityRole="alert">
            <Text style={styles.successBannerText}>Fitness goals saved successfully.</Text>
          </View>
        ) : null}

        {isDefault ? (
          <View style={styles.infoBanner}>
            <Text style={styles.infoBannerText}>
              Showing recommended default goals. Tap Edit Goals to customize and save your targets.
            </Text>
          </View>
        ) : null}

        <GoalCard
          title="Daily Steps"
          periodLabel={`Today · ${progress.date}`}
          metric={progress.dailySteps}
          formatValue={(value) => `${formatSteps(value)} steps`}
          testID="goal-card-steps"
        />

        <GoalCard
          title="Daily Active Minutes"
          periodLabel={`Today · ${progress.date}`}
          metric={progress.dailyActiveMinutes}
          formatValue={formatActiveMinutes}
          testID="goal-card-active-minutes"
        />

        <GoalCard
          title="Weekly Workouts"
          periodLabel="Last 7 days"
          metric={progress.weeklyWorkouts}
          formatValue={(value) => (value === 1 ? '1 workout' : `${value} workouts`)}
          testID="goal-card-weekly-workouts"
        />

        <Pressable
          style={({ pressed }) => [styles.primaryButton, pressed && styles.buttonPressed]}
          onPress={() => {
            setSavedNotice(false);
            setEditing(true);
          }}
          accessibilityRole="button"
          accessibilityLabel="Edit fitness goals"
          testID="edit-goals-button"
        >
          <Text style={styles.primaryButtonText}>Edit Goals</Text>
        </Pressable>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    gap: SPACING.md,
    paddingBottom: SPACING.xxl,
  },
  header: {
    gap: SPACING.xs,
    marginBottom: SPACING.xs,
  },
  formHeader: {
    gap: SPACING.xs,
    marginBottom: SPACING.md,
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
  successBanner: {
    backgroundColor: COLORS.successSurface,
    borderWidth: 1,
    borderColor: COLORS.success,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
  },
  successBannerText: {
    color: COLORS.success,
    fontSize: FONT_SIZE.sm,
    fontWeight: '600',
  },
  infoBanner: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
  },
  infoBannerText: {
    color: COLORS.primaryDark,
    fontSize: FONT_SIZE.xs,
    lineHeight: 18,
  },
  primaryButton: {
    marginTop: SPACING.sm,
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    paddingVertical: SPACING.md,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  buttonPressed: {
    opacity: 0.85,
  },
  primaryButtonText: {
    color: COLORS.surface,
    fontSize: FONT_SIZE.md,
    fontWeight: '600',
  },
});
