import React from 'react';
import { StyleSheet, View } from 'react-native';
import { COLORS, RADIUS } from '../constants/theme';
import type { GoalProgressStatus } from '../types/goals';

interface GoalProgressBarProps {
  readonly percentCompleted: number;
  readonly status: GoalProgressStatus;
  readonly accessibilityLabel: string;
}

export function GoalProgressBar({
  percentCompleted,
  status,
  accessibilityLabel,
}: GoalProgressBarProps) {
  const safePercent = Number.isFinite(percentCompleted) ? Math.max(0, percentCompleted) : 0;
  const fillWidth = Math.min(100, safePercent);
  const fillColor =
    status === 'completed' || status === 'exceeded'
      ? COLORS.success
      : status === 'no_data'
        ? COLORS.border
        : COLORS.primary;

  return (
    <View
      style={styles.track}
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(fillWidth) }}
    >
      <View
        style={[
          styles.fill,
          {
            width: `${fillWidth}%`,
            backgroundColor: fillColor,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: 10,
    width: '100%',
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surfaceMuted,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: RADIUS.full,
  },
});
