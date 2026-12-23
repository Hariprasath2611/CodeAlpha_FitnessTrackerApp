import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS, FONT_SIZE, RADIUS, SPACING } from '../constants/theme';
import type { DailyActivity } from '../types/activity';
import { formatActiveMinutes, formatDistanceKm, formatSteps } from '../utils/activitySummary';
import { formatCalories } from '../utils/workoutSummary';

interface ActivityCardProps {
  readonly activity: DailyActivity;
  readonly isToday?: boolean;
  readonly onPress: (activity: DailyActivity) => void;
}

export function ActivityCard({ activity, isToday = false, onPress }: ActivityCardProps) {
  return (
    <Pressable
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
      onPress={() => onPress(activity)}
      accessibilityRole="button"
      accessibilityLabel={`Edit daily activity for ${activity.activityDate}`}
      testID={`activity-card-${activity.id}`}
    >
      <View style={styles.headerRow}>
        <View style={styles.dateRow}>
          <Ionicons name="calendar-outline" size={16} color={COLORS.primary} />
          <Text style={styles.dateText}>{activity.activityDate}</Text>
          {isToday ? (
            <View style={styles.todayBadge}>
              <Text style={styles.todayBadgeText}>Today</Text>
            </View>
          ) : null}
        </View>
        <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
      </View>

      <View style={styles.metricsGrid}>
        <View style={styles.metricItem}>
          <Text style={styles.metricValue}>{formatSteps(activity.steps)}</Text>
          <Text style={styles.metricLabel}>Steps</Text>
        </View>
        <View style={styles.metricItem}>
          <Text style={styles.metricValue}>{formatDistanceKm(activity.distanceKm)}</Text>
          <Text style={styles.metricLabel}>Distance</Text>
        </View>
        <View style={styles.metricItem}>
          <Text style={styles.metricValue}>{formatCalories(activity.caloriesBurned)}</Text>
          <Text style={styles.metricLabel}>Calories</Text>
        </View>
        <View style={styles.metricItem}>
          <Text style={styles.metricValue}>{formatActiveMinutes(activity.activeMinutes)}</Text>
          <Text style={styles.metricLabel}>Active</Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  cardPressed: {
    opacity: 0.85,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  dateText: {
    fontSize: FONT_SIZE.md,
    fontWeight: '600',
    color: COLORS.text,
  },
  todayBadge: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: RADIUS.full,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
  },
  todayBadgeText: {
    fontSize: FONT_SIZE.xs,
    fontWeight: '600',
    color: COLORS.primaryDark,
  },
  metricsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  metricItem: {
    flex: 1,
    gap: 2,
  },
  metricValue: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '600',
    color: COLORS.text,
  },
  metricLabel: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textMuted,
  },
});
