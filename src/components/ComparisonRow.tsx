import React from 'react';
import { StyleSheet, Text, View, type TextStyle, type ViewStyle } from 'react-native';
import { COLORS, FONT_SIZE, RADIUS, SPACING } from '../constants/theme';
import type { PeriodComparisonMetric } from '../types/analytics';

interface ComparisonRowProps {
  readonly label: string;
  readonly metric: PeriodComparisonMetric;
  readonly formatValue: (value: number) => string;
  readonly formatDelta?: (delta: number) => string;
}

export function ComparisonRow({
  label,
  metric,
  formatValue,
  formatDelta = (delta) => formatValue(Math.abs(delta)),
}: ComparisonRowProps) {
  const currentText = metric.currentValue !== null ? formatValue(metric.currentValue) : '—';
  const previousText = metric.previousValue !== null ? formatValue(metric.previousValue) : '—';

  let badgeText = 'Insufficient data';
  let badgeStyle: ViewStyle = styles.badgeNeutral;
  let badgeTextStyle: TextStyle = styles.badgeTextNeutral;

  if (metric.status === 'no_previous_baseline') {
    badgeText =
      metric.absoluteDelta !== null && metric.absoluteDelta > 0
        ? `+${formatDelta(metric.absoluteDelta)} (no baseline)`
        : 'No baseline';
  } else if (metric.status === 'available' && metric.absoluteDelta !== null) {
    const sign = metric.absoluteDelta > 0 ? '+' : metric.absoluteDelta < 0 ? '-' : '';
    const pctText =
      metric.percentageDelta !== null
        ? ` (${metric.percentageDelta > 0 ? '+' : ''}${metric.percentageDelta}%)`
        : '';
    badgeText = `${sign}${formatDelta(metric.absoluteDelta)}${pctText}`;

    if (metric.absoluteDelta > 0) {
      badgeStyle = styles.badgePositive;
      badgeTextStyle = styles.badgeTextPositive;
    } else if (metric.absoluteDelta < 0) {
      badgeStyle = styles.badgeNegative;
      badgeTextStyle = styles.badgeTextNegative;
    }
  }

  return (
    <View style={styles.row}>
      <View style={styles.left}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.valuesText}>
          Prev: {previousText} · Now: {currentText}
        </Text>
      </View>
      <View style={[styles.badge, badgeStyle]}>
        <Text style={[styles.badgeText, badgeTextStyle]}>{badgeText}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
    paddingVertical: SPACING.xs + 2,
  },
  left: {
    flex: 1,
    gap: 2,
  },
  label: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '600',
    color: COLORS.text,
  },
  valuesText: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textSecondary,
  },
  badge: {
    borderRadius: RADIUS.full,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
  },
  badgeNeutral: {
    backgroundColor: COLORS.surfaceMuted,
  },
  badgePositive: {
    backgroundColor: COLORS.successSurface,
  },
  badgeNegative: {
    backgroundColor: COLORS.errorSurface,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  badgeTextNeutral: {
    color: COLORS.textSecondary,
  },
  badgeTextPositive: {
    color: COLORS.success,
  },
  badgeTextNegative: {
    color: COLORS.error,
  },
});
