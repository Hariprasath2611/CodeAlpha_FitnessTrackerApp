import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { COLORS, FONT_SIZE, RADIUS, SPACING } from '../constants/theme';
import type { DailySeriesPoint } from '../types/analytics';

interface AnalyticsBarChartProps {
  readonly title: string;
  readonly unitLabel: string;
  readonly data: readonly DailySeriesPoint[];
  readonly accentColor?: string;
  readonly formatValue: (value: number) => string;
  readonly emptyMessage?: string;
  readonly testID?: string;
}

const CHART_HEIGHT = 120;

export function AnalyticsBarChart({
  title,
  unitLabel,
  data,
  accentColor = COLORS.primary,
  formatValue,
  emptyMessage = 'No recorded data in this period.',
  testID,
}: AnalyticsBarChartProps) {
  const stats = useMemo(() => {
    const recorded = data.filter(
      (point): point is DailySeriesPoint & { readonly value: number } =>
        !point.isMissing && point.value !== null,
    );
    const maxValue = recorded.reduce((max, point) => Math.max(max, point.value), 0);
    const peakPoint =
      recorded.length > 0
        ? recorded.reduce((best, point) => (point.value >= best.value ? point : best))
        : null;
    return {
      totalDays: data.length,
      recordedCount: recorded.length,
      missingCount: data.length - recorded.length,
      maxValue,
      peakPoint,
    };
  }, [data]);

  const showEveryNthLabel = stats.totalDays <= 10 ? 1 : stats.totalDays <= 31 ? 5 : 14;
  const barSlotWidth = stats.totalDays <= 7 ? 38 : stats.totalDays <= 14 ? 28 : 22;

  const summaryText =
    stats.recordedCount === 0
      ? emptyMessage
      : `${stats.recordedCount} of ${stats.totalDays} days recorded${
          stats.missingCount > 0 ? ` (${stats.missingCount} missing)` : ''
        }${stats.peakPoint ? ` · Peak: ${formatValue(stats.peakPoint.value)} on ${stats.peakPoint.date}` : ''}`;

  return (
    <View style={styles.card} testID={testID}>
      <View style={styles.header}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.unit}>{unitLabel}</Text>
      </View>

      {stats.recordedCount === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyText}>{emptyMessage}</Text>
        </View>
      ) : (
        <>
          <View style={styles.axisMeta}>
            <Text style={styles.axisLabel}>Max: {formatValue(stats.maxValue)}</Text>
            <View style={styles.legendRow}>
              <View style={[styles.legendSwatch, { backgroundColor: accentColor }]} />
              <Text style={styles.legendText}>Recorded</Text>
              <View style={styles.legendMissingSwatch} />
              <Text style={styles.legendText}>No data</Text>
            </View>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={stats.totalDays > 10}
            contentContainerStyle={styles.barsContainer}
          >
            {data.map((point, index) => {
              const isLast = index === data.length - 1;
              const shouldShowLabel = index % showEveryNthLabel === 0 || isLast;
              const hasValue = !point.isMissing && point.value !== null;
              const barHeight =
                hasValue && stats.maxValue > 0
                  ? Math.max(point.value > 0 ? 6 : 2, Math.round((point.value / stats.maxValue) * CHART_HEIGHT))
                  : 0;

              const barAccessibilityLabel = hasValue
                ? `${point.date}: ${formatValue(point.value)}`
                : `${point.date}: no data recorded`;

              return (
                <View
                  key={point.date}
                  style={[styles.barSlot, { width: barSlotWidth }]}
                  accessible
                  accessibilityLabel={barAccessibilityLabel}
                >
                  <View style={styles.barTrack}>
                    {hasValue ? (
                      <View
                        style={[
                          styles.barFill,
                          {
                            height: barHeight,
                            backgroundColor: point.value > 0 ? accentColor : COLORS.textMuted,
                          },
                        ]}
                      />
                    ) : (
                      <View style={styles.missingMarker} />
                    )}
                  </View>
                  <Text style={styles.xLabel} numberOfLines={1}>
                    {shouldShowLabel ? point.label : ''}
                  </Text>
                </View>
              );
            })}
          </ScrollView>
        </>
      )}

      <Text style={styles.summary} accessibilityRole="summary">
        {summaryText}
      </Text>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  title: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '600',
    color: COLORS.text,
  },
  unit: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textMuted,
    fontWeight: '500',
  },
  axisMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  axisLabel: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  legendSwatch: {
    width: 8,
    height: 8,
    borderRadius: 2,
  },
  legendMissingSwatch: {
    width: 8,
    height: 8,
    borderRadius: 2,
    marginLeft: 6,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: COLORS.textMuted,
  },
  legendText: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  barsContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 6,
    paddingVertical: SPACING.xs,
    minWidth: '100%',
  },
  barSlot: {
    alignItems: 'center',
    gap: 4,
  },
  barTrack: {
    height: CHART_HEIGHT,
    width: '100%',
    justifyContent: 'flex-end',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  barFill: {
    width: '70%',
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
  },
  missingMarker: {
    width: '65%',
    height: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: COLORS.border,
    borderBottomWidth: 0,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
    backgroundColor: COLORS.surfaceMuted,
  },
  xLabel: {
    fontSize: 10,
    color: COLORS.textMuted,
    height: 14,
  },
  emptyBox: {
    paddingVertical: SPACING.xl,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: RADIUS.md,
  },
  emptyText: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  summary: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textMuted,
    lineHeight: 16,
  },
});
