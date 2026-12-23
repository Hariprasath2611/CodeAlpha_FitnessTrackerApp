import React, { useMemo } from 'react';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { ActivityCard } from '../components/ActivityCard';
import { EmptyState } from '../components/EmptyState';
import { ErrorState } from '../components/ErrorState';
import { LoadingState } from '../components/LoadingState';
import { ScreenContainer } from '../components/ScreenContainer';
import { COLORS, FONT_SIZE, RADIUS, SPACING } from '../constants/theme';
import { useDailyActivities } from '../hooks/useDailyActivities';
import type { ActivityStackParamList } from '../navigation/types';
import type { DailyActivity } from '../types/activity';
import {
  formatActiveMinutes,
  formatDistanceKm,
  formatSteps,
  getActivityForDate,
} from '../utils/activitySummary';
import { formatLocalIsoDate } from '../utils/date';
import { formatCalories } from '../utils/workoutSummary';

type ActivityScreenProps = NativeStackScreenProps<ActivityStackParamList, 'ActivityHistory'>;

export function ActivityScreen({ navigation }: ActivityScreenProps) {
  const { activities, loading, refreshing, error, reload, refresh } = useDailyActivities();
  const todayDate = formatLocalIsoDate();
  const todayActivity = useMemo(
    () => getActivityForDate(activities, todayDate),
    [activities, todayDate],
  );

  const handleOpenAdd = (): void => {
    navigation.navigate('AddActivity');
  };

  const handleSelectActivity = (activity: DailyActivity): void => {
    navigation.navigate('EditActivity', { activityId: activity.id });
  };

  if (loading && activities.length === 0) {
    return <LoadingState message="Loading daily activity..." />;
  }

  if (error && activities.length === 0) {
    return (
      <ErrorState
        title="Could not load activity"
        message={error}
        onRetry={() => {
          void reload();
        }}
        retryLabel="Retry"
      />
    );
  }

  const listHeader = (
    <View style={styles.headerBlock}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Today&apos;s Activity</Text>
        <Text style={styles.todayDateLabel}>{todayDate}</Text>
      </View>

      {todayActivity ? (
        <Pressable
          style={({ pressed }) => [styles.todayCard, pressed && styles.cardPressed]}
          onPress={() => handleSelectActivity(todayActivity)}
          accessibilityRole="button"
          accessibilityLabel={`Edit today's activity for ${todayActivity.activityDate}`}
          testID="today-activity-card"
        >
          <View style={styles.todayStatsRow}>
            <View style={styles.todayStat} testID="today-steps">
              <Text style={styles.todayStatValue}>{formatSteps(todayActivity.steps)}</Text>
              <Text style={styles.todayStatLabel}>Steps</Text>
            </View>
            <View style={styles.todayStat} testID="today-distance">
              <Text style={styles.todayStatValue}>
                {formatDistanceKm(todayActivity.distanceKm)}
              </Text>
              <Text style={styles.todayStatLabel}>Distance</Text>
            </View>
          </View>
          <View style={styles.todayDivider} />
          <View style={styles.todayStatsRow}>
            <View style={styles.todayStat} testID="today-calories">
              <Text style={styles.todayStatValue}>
                {formatCalories(todayActivity.caloriesBurned)}
              </Text>
              <Text style={styles.todayStatLabel}>Calories</Text>
            </View>
            <View style={styles.todayStat} testID="today-active-minutes">
              <Text style={styles.todayStatValue}>
                {formatActiveMinutes(todayActivity.activeMinutes)}
              </Text>
              <Text style={styles.todayStatLabel}>Active Min</Text>
            </View>
          </View>
        </Pressable>
      ) : (
        <EmptyState
          icon="footsteps-outline"
          title="No activity logged for today"
          description="Tap Add Activity to record today's steps, distance, calories, and active minutes."
          footerNote="Manual entry only — no device step-count sensors are connected."
        />
      )}

      {activities.length > 0 ? (
        <Text style={styles.historyTitle}>Activity History</Text>
      ) : null}
    </View>
  );

  return (
    <ScreenContainer style={styles.container}>
      <View style={styles.topBar}>
        <Text style={styles.countText}>
          {activities.length === 1 ? '1 day logged' : `${activities.length} days logged`}
        </Text>
        <Pressable
          style={({ pressed }) => [styles.addButton, pressed && styles.addButtonPressed]}
          onPress={handleOpenAdd}
          accessibilityRole="button"
          accessibilityLabel="Add activity"
          testID="add-activity-button"
        >
          <Ionicons name="add" size={18} color={COLORS.surface} />
          <Text style={styles.addButtonText}>Add Activity</Text>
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
        data={activities}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <ActivityCard
            activity={item}
            isToday={item.activityDate === todayDate}
            onPress={handleSelectActivity}
          />
        )}
        ListHeaderComponent={listHeader}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        contentContainerStyle={
          activities.length === 0 ? styles.emptyListContent : styles.listContent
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
          <View style={styles.historyEmptyNote}>
            <Text style={styles.historyEmptyText}>No daily activity records saved yet.</Text>
          </View>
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
  headerBlock: {
    gap: SPACING.sm,
    marginBottom: SPACING.md,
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
  todayDateLabel: {
    fontSize: FONT_SIZE.xs,
    fontWeight: '500',
    color: COLORS.textMuted,
  },
  todayCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.primary,
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  cardPressed: {
    opacity: 0.85,
  },
  todayStatsRow: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  todayStat: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  todayStatValue: {
    fontSize: FONT_SIZE.xl,
    fontWeight: '700',
    color: COLORS.text,
  },
  todayStatLabel: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textMuted,
  },
  todayDivider: {
    height: 1,
    backgroundColor: COLORS.border,
  },
  historyTitle: {
    marginTop: SPACING.sm,
    fontSize: FONT_SIZE.md,
    fontWeight: '600',
    color: COLORS.text,
  },
  listContent: {
    paddingBottom: SPACING.xl,
  },
  emptyListContent: {
    flexGrow: 1,
    paddingBottom: SPACING.xl,
  },
  historyEmptyNote: {
    paddingVertical: SPACING.md,
    alignItems: 'center',
  },
  historyEmptyText: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.textMuted,
  },
  separator: {
    height: SPACING.sm,
  },
});
