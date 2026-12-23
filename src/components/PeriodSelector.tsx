import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { COLORS, FONT_SIZE, RADIUS, SPACING } from '../constants/theme';
import type { AnalyticsDateRange, AnalyticsPeriodKey } from '../types/analytics';
import { ANALYTICS_PERIOD_LABELS, validateCustomDateRange } from '../utils/analyticsRange';
import { formatLocalIsoDate, shiftIsoDate } from '../utils/date';

const PERIOD_OPTIONS: readonly { readonly key: AnalyticsPeriodKey; readonly shortLabel: string }[] = [
  { key: '7d', shortLabel: '7D' },
  { key: '30d', shortLabel: '30D' },
  { key: '90d', shortLabel: '90D' },
  { key: 'all', shortLabel: 'All' },
  { key: 'custom', shortLabel: 'Custom' },
];

interface PeriodSelectorProps {
  readonly selectedPeriod: AnalyticsPeriodKey;
  readonly activeRange: AnalyticsDateRange | null;
  readonly customRange: AnalyticsDateRange | null;
  readonly onSelectPeriod: (period: AnalyticsPeriodKey) => void;
  readonly onApplyCustomRange: (range: AnalyticsDateRange) => void;
}

export function PeriodSelector({
  selectedPeriod,
  activeRange,
  customRange,
  onSelectPeriod,
  onApplyCustomRange,
}: PeriodSelectorProps) {
  const defaultEnd = formatLocalIsoDate();
  const defaultStart = shiftIsoDate(defaultEnd, -6);

  const [startInput, setStartInput] = useState(customRange?.startDate ?? defaultStart);
  const [endInput, setEndInput] = useState(customRange?.endDate ?? defaultEnd);
  const [customError, setCustomError] = useState<string | null>(null);

  const handleApplyCustom = (): void => {
    const result = validateCustomDateRange(startInput, endInput);
    if (!result.ok || !result.range) {
      setCustomError(result.error ?? 'Invalid date range.');
      return;
    }
    setCustomError(null);
    onApplyCustomRange(result.range);
  };

  return (
    <View style={styles.container}>
      <View style={styles.chipRow}>
        {PERIOD_OPTIONS.map((option) => {
          const isSelected = selectedPeriod === option.key;
          return (
            <Pressable
              key={option.key}
              style={[styles.chip, isSelected && styles.chipSelected]}
              onPress={() => {
                setCustomError(null);
                onSelectPeriod(option.key);
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={`Select period ${ANALYTICS_PERIOD_LABELS[option.key]}`}
              testID={`period-chip-${option.key}`}
            >
              <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>
                {option.shortLabel}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.activeRangeText} testID="active-period-label">
        {ANALYTICS_PERIOD_LABELS[selectedPeriod]}
        {activeRange ? ` · ${activeRange.startDate} to ${activeRange.endDate}` : ' · No records yet'}
      </Text>

      {selectedPeriod === 'custom' ? (
        <View style={styles.customBox}>
          <View style={styles.inputRow}>
            <View style={styles.inputCol}>
              <Text style={styles.inputLabel}>Start (YYYY-MM-DD)</Text>
              <TextInput
                style={styles.input}
                value={startInput}
                onChangeText={(text) => {
                  setStartInput(text);
                  if (customError) {
                    setCustomError(null);
                  }
                }}
                placeholder="2026-12-01"
                placeholderTextColor={COLORS.textMuted}
                autoCapitalize="none"
                autoCorrect={false}
                testID="custom-start-date-input"
              />
            </View>
            <View style={styles.inputCol}>
              <Text style={styles.inputLabel}>End (YYYY-MM-DD)</Text>
              <TextInput
                style={styles.input}
                value={endInput}
                onChangeText={(text) => {
                  setEndInput(text);
                  if (customError) {
                    setCustomError(null);
                  }
                }}
                placeholder="2026-12-23"
                placeholderTextColor={COLORS.textMuted}
                autoCapitalize="none"
                autoCorrect={false}
                testID="custom-end-date-input"
              />
            </View>
          </View>

          {customError ? (
            <Text style={styles.errorText} accessibilityRole="alert">
              {customError}
            </Text>
          ) : null}

          <Pressable
            style={({ pressed }) => [styles.applyButton, pressed && styles.buttonPressed]}
            onPress={handleApplyCustom}
            accessibilityRole="button"
            accessibilityLabel="Apply custom date range"
            testID="apply-custom-range-button"
          >
            <Text style={styles.applyButtonText}>Apply Range</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: SPACING.sm,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.xs,
  },
  chip: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs + 2,
    minHeight: 36,
    justifyContent: 'center',
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  chipText: {
    fontSize: FONT_SIZE.xs,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  chipTextSelected: {
    color: COLORS.surface,
  },
  activeRangeText: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  customBox: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.md,
    gap: SPACING.sm,
  },
  inputRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  inputCol: {
    flex: 1,
    gap: 4,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs + 2,
    fontSize: FONT_SIZE.xs,
    color: COLORS.text,
    backgroundColor: COLORS.background,
  },
  errorText: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.error,
  },
  applyButton: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.sm,
    paddingVertical: SPACING.sm,
    alignItems: 'center',
  },
  buttonPressed: {
    opacity: 0.85,
  },
  applyButtonText: {
    color: COLORS.surface,
    fontSize: FONT_SIZE.xs,
    fontWeight: '600',
  },
});
