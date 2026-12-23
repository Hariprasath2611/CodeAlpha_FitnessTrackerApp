import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { COLORS, FONT_SIZE, RADIUS, SPACING } from '../constants/theme';
import type { CreateDailyActivityInput } from '../types/activity';
import {
  createDefaultActivityFormValues,
  validateDailyActivityFormValues,
  type DailyActivityFormErrors,
  type DailyActivityFormField,
  type DailyActivityFormValues,
} from '../utils/activityForm';
import { getErrorMessage } from '../utils/errors';

interface DailyActivityFormProps {
  readonly initialValues?: DailyActivityFormValues;
  readonly submitLabel: string;
  readonly onSubmit: (input: CreateDailyActivityInput) => Promise<void>;
  readonly onCancel: () => void;
  readonly footerSlot?: React.ReactNode;
}

export function DailyActivityForm({
  initialValues,
  submitLabel,
  onSubmit,
  onCancel,
  footerSlot,
}: DailyActivityFormProps) {
  const [values, setValues] = useState<DailyActivityFormValues>(
    initialValues ?? createDefaultActivityFormValues(),
  );
  const [errors, setErrors] = useState<DailyActivityFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const updateField = (field: DailyActivityFormField, nextValue: string): void => {
    setValues((current) => ({ ...current, [field]: nextValue }));
    setErrors((current) => {
      if (!current[field]) {
        return current;
      }
      const copy = { ...current };
      delete copy[field];
      return copy;
    });
    if (submitError) {
      setSubmitError(null);
    }
  };

  const handleSubmit = async (): Promise<void> => {
    if (submittingRef.current) {
      return;
    }

    const parsed = validateDailyActivityFormValues(values);
    if (!parsed.ok) {
      setErrors(parsed.errors);
      setSubmitError(null);
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    setErrors({});
    setSubmitError(null);

    try {
      await onSubmit(parsed.data);
    } catch (error) {
      setSubmitError(getErrorMessage(error, 'Failed to save daily activity. Please try again.'));
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {submitError ? (
          <View style={styles.bannerError} accessibilityRole="alert">
            <Text style={styles.bannerErrorText}>{submitError}</Text>
          </View>
        ) : null}

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Activity Date (YYYY-MM-DD) *</Text>
          <TextInput
            style={[styles.input, errors.activityDate && styles.inputError]}
            value={values.activityDate}
            onChangeText={(text) => updateField('activityDate', text)}
            placeholder="2026-12-23"
            placeholderTextColor={COLORS.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
            editable={!submitting}
            accessibilityLabel="Activity date"
            testID="activity-date-input"
          />
          {errors.activityDate ? (
            <Text style={styles.errorText}>{errors.activityDate}</Text>
          ) : null}
        </View>

        <View style={styles.row}>
          <View style={[styles.fieldGroup, styles.half]}>
            <Text style={styles.label}>Steps *</Text>
            <TextInput
              style={[styles.input, errors.steps && styles.inputError]}
              value={values.steps}
              onChangeText={(text) => updateField('steps', text)}
              placeholder="8000"
              placeholderTextColor={COLORS.textMuted}
              keyboardType="number-pad"
              editable={!submitting}
              accessibilityLabel="Steps"
              testID="activity-steps-input"
            />
            {errors.steps ? <Text style={styles.errorText}>{errors.steps}</Text> : null}
          </View>

          <View style={[styles.fieldGroup, styles.half]}>
            <Text style={styles.label}>Distance (km) *</Text>
            <TextInput
              style={[styles.input, errors.distanceKm && styles.inputError]}
              value={values.distanceKm}
              onChangeText={(text) => updateField('distanceKm', text)}
              placeholder="6.2"
              placeholderTextColor={COLORS.textMuted}
              keyboardType="decimal-pad"
              editable={!submitting}
              accessibilityLabel="Distance in kilometres"
              testID="activity-distance-input"
            />
            {errors.distanceKm ? (
              <Text style={styles.errorText}>{errors.distanceKm}</Text>
            ) : null}
          </View>
        </View>

        <View style={styles.row}>
          <View style={[styles.fieldGroup, styles.half]}>
            <Text style={styles.label}>Calories (kcal) *</Text>
            <TextInput
              style={[styles.input, errors.caloriesBurned && styles.inputError]}
              value={values.caloriesBurned}
              onChangeText={(text) => updateField('caloriesBurned', text)}
              placeholder="320"
              placeholderTextColor={COLORS.textMuted}
              keyboardType="decimal-pad"
              editable={!submitting}
              accessibilityLabel="Calories burned"
              testID="activity-calories-input"
            />
            {errors.caloriesBurned ? (
              <Text style={styles.errorText}>{errors.caloriesBurned}</Text>
            ) : null}
          </View>

          <View style={[styles.fieldGroup, styles.half]}>
            <Text style={styles.label}>Active Minutes *</Text>
            <TextInput
              style={[styles.input, errors.activeMinutes && styles.inputError]}
              value={values.activeMinutes}
              onChangeText={(text) => updateField('activeMinutes', text)}
              placeholder="45"
              placeholderTextColor={COLORS.textMuted}
              keyboardType="number-pad"
              editable={!submitting}
              accessibilityLabel="Active minutes"
              testID="activity-minutes-input"
            />
            {errors.activeMinutes ? (
              <Text style={styles.errorText}>{errors.activeMinutes}</Text>
            ) : null}
          </View>
        </View>

        <Text style={styles.helperNote}>
          Manual entry only. Device step-count sensors are not connected in this version.
        </Text>

        <View style={styles.actions}>
          <Pressable
            style={({ pressed }) => [
              styles.primaryButton,
              (pressed || submitting) && styles.buttonDisabled,
            ]}
            onPress={() => {
              void handleSubmit();
            }}
            disabled={submitting}
            accessibilityRole="button"
            accessibilityLabel={submitLabel}
            testID="activity-submit-button"
          >
            {submitting ? (
              <ActivityIndicator size="small" color={COLORS.surface} />
            ) : (
              <Text style={styles.primaryButtonText}>{submitLabel}</Text>
            )}
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.secondaryButton, pressed && styles.buttonDisabled]}
            onPress={onCancel}
            disabled={submitting}
            accessibilityRole="button"
            accessibilityLabel="Cancel"
            testID="activity-cancel-button"
          >
            <Text style={styles.secondaryButtonText}>Cancel</Text>
          </Pressable>
        </View>

        {footerSlot}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: SPACING.xxl,
    gap: SPACING.lg,
  },
  bannerError: {
    backgroundColor: COLORS.errorSurface,
    borderWidth: 1,
    borderColor: COLORS.error,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
  },
  bannerErrorText: {
    color: COLORS.error,
    fontSize: FONT_SIZE.sm,
  },
  fieldGroup: {
    gap: SPACING.xs,
  },
  label: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '600',
    color: COLORS.text,
  },
  input: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
    fontSize: FONT_SIZE.md,
    color: COLORS.text,
  },
  inputError: {
    borderColor: COLORS.error,
  },
  errorText: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.error,
  },
  row: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  half: {
    flex: 1,
  },
  helperNote: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textMuted,
    lineHeight: 18,
  },
  actions: {
    gap: SPACING.sm,
    marginTop: SPACING.xs,
  },
  primaryButton: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    paddingVertical: SPACING.md,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  primaryButtonText: {
    color: COLORS.surface,
    fontSize: FONT_SIZE.md,
    fontWeight: '600',
  },
  secondaryButton: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: SPACING.md,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  secondaryButtonText: {
    color: COLORS.textSecondary,
    fontSize: FONT_SIZE.md,
    fontWeight: '600',
  },
  buttonDisabled: {
    opacity: 0.65,
  },
});
