import React from 'react';
import { StyleSheet, Text, View, type TextStyle, type ViewStyle } from 'react-native';
import { COLORS, FONT_SIZE, RADIUS, SPACING } from '../constants/theme';
import type { GoalProgressMetric } from '../types/goals';
import { GoalProgressBar } from './GoalProgressBar';

interface GoalCardProps {
  readonly title: string;
  readonly periodLabel: string;
  readonly metric: GoalProgressMetric;
  readonly formatValue: (value: number) => string;
  readonly testID?: string;
}

export function GoalCard({ title, periodLabel, metric, formatValue, testID }: GoalCardProps) {
  const actualText = metric.actual !== null ? formatValue(metric.actual) : 'No record';
  const targetText = formatValue(metric.target);

  let statusLabel = `${metric.percentCompleted}%`;
  let statusBadgeStyle: ViewStyle = styles.badgeDefault;
  let statusTextStyle: TextStyle = styles.badgeTextDefault;
  let detailText = `${formatValue(metric.remaining)} remaining`;

  if (metric.status === 'no_data') {
    statusLabel = 'No data';
    detailText = 'Log today’s activity to track progress (missing data is not counted as zero).';
  } else if (metric.status === 'completed') {
    statusLabel = 'Reached (100%)';
    statusBadgeStyle = styles.badgeSuccess;
    statusTextStyle = styles.badgeTextSuccess;
    detailText = 'Goal reached!';
  } else if (metric.status === 'exceeded') {
    statusLabel = `Exceeded (${metric.percentCompleted}%)`;
    statusBadgeStyle = styles.badgeSuccess;
    statusTextStyle = styles.badgeTextSuccess;
    detailText = `Exceeded by ${formatValue(metric.exceededBy)}`;
  }

  return (
    <View style={styles.card} testID={testID}>
      <View style={styles.headerRow}>
        <View style={styles.titleBlock}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.period}>{periodLabel}</Text>
        </View>
        <View style={[styles.badge, statusBadgeStyle]}>
          <Text style={[styles.badgeText, statusTextStyle]}>{statusLabel}</Text>
        </View>
      </View>

      <Text style={styles.progressNumbers}>
        {actualText} / {targetText}
      </Text>

      <GoalProgressBar
        percentCompleted={metric.percentCompleted}
        status={metric.status}
        accessibilityLabel={`${title}: ${actualText} of ${targetText}, ${statusLabel}`}
      />

      <Text style={styles.detail}>{detailText}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.lg,
    gap: SPACING.sm,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  titleBlock: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: FONT_SIZE.md,
    fontWeight: '600',
    color: COLORS.text,
  },
  period: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textMuted,
  },
  badge: {
    borderRadius: RADIUS.full,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: 4,
  },
  badgeDefault: {
    backgroundColor: COLORS.primaryLight,
  },
  badgeSuccess: {
    backgroundColor: COLORS.successSurface,
  },
  badgeText: {
    fontSize: FONT_SIZE.xs,
    fontWeight: '600',
  },
  badgeTextDefault: {
    color: COLORS.primaryDark,
  },
  badgeTextSuccess: {
    color: COLORS.success,
  },
  progressNumbers: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '600',
    color: COLORS.text,
  },
  detail: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
});
