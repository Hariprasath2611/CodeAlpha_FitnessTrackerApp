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
import { GOAL_LIMITS } from '../constants/goals';
import { COLORS, FONT_SIZE, RADIUS, SPACING } from '../constants/theme';
import type { FitnessGoals, UpdateFitnessGoalsInput } from '../types/goals';
import { getErrorMessage } from '../utils/errors';
import {
  goalsToFormValues,
  validateGoalFormValues,
  type GoalFormErrors,
  type GoalFormField,
  type GoalFormValues,
} from '../utils/goalValidation';

interface GoalFormProps {
  readonly initialGoals: FitnessGoals;
  readonly onSubmit: (input: UpdateFitnessGoalsInput) => Promise<void>;
  readonly onCancel: () => void;
}

export function GoalForm({ initialGoals, onSubmit, onCancel }: GoalFormProps) {
  const [values, setValues] = useState<GoalFormValues>(() => goalsToFormValues(initialGoals));
  const [errors, setErrors] = useState<GoalFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const updateField = (field: GoalFormField, nextValue: string): void => {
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

    const parsed = validateGoalFormValues(values);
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
      setSubmitError(getErrorMessage(error, 'Failed to save fitness goals. Please try again.'));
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
          <Text style={styles.label}>Daily Step Goal *</Text>
          <TextInput
            style={[styles.input, errors.dailySteps && styles.inputError]}
            value={values.dailySteps}
            onChangeText={(text) => updateField('dailySteps', text)}
            placeholder="8000"
            placeholderTextColor={COLORS.textMuted}
            keyboardType="number-pad"
            editable={!submitting}
            accessibilityLabel="Daily step goal"
            testID="goal-steps-input"
          />
          <Text style={styles.hint}>
            Range: {GOAL_LIMITS.dailySteps.min}–{GOAL_LIMITS.dailySteps.max.toLocaleString('en-US')}{' '}
            steps/day
          </Text>
          {errors.dailySteps ? <Text style={styles.errorText}>{errors.dailySteps}</Text> : null}
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Daily Active Minutes Goal *</Text>
          <TextInput
            style={[styles.input, errors.dailyActiveMinutes && styles.inputError]}
            value={values.dailyActiveMinutes}
            onChangeText={(text) => updateField('dailyActiveMinutes', text)}
            placeholder="30"
            placeholderTextColor={COLORS.textMuted}
            keyboardType="number-pad"
            editable={!submitting}
            accessibilityLabel="Daily active minutes goal"
            testID="goal-active-minutes-input"
          />
          <Text style={styles.hint}>
            Range: {GOAL_LIMITS.dailyActiveMinutes.min}–
            {GOAL_LIMITS.dailyActiveMinutes.max.toLocaleString('en-US')} min/day
          </Text>
          {errors.dailyActiveMinutes ? (
            <Text style={styles.errorText}>{errors.dailyActiveMinutes}</Text>
          ) : null}
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Weekly Workout Goal *</Text>
          <TextInput
            style={[styles.input, errors.weeklyWorkouts && styles.inputError]}
            value={values.weeklyWorkouts}
            onChangeText={(text) => updateField('weeklyWorkouts', text)}
            placeholder="4"
            placeholderTextColor={COLORS.textMuted}
            keyboardType="number-pad"
            editable={!submitting}
            accessibilityLabel="Weekly workout goal"
            testID="goal-weekly-workouts-input"
          />
          <Text style={styles.hint}>
            Range: {GOAL_LIMITS.weeklyWorkouts.min}–{GOAL_LIMITS.weeklyWorkouts.max} workouts/week
          </Text>
          {errors.weeklyWorkouts ? (
            <Text style={styles.errorText}>{errors.weeklyWorkouts}</Text>
          ) : null}
        </View>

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
            accessibilityLabel="Save fitness goals"
            testID="goal-submit-button"
          >
            {submitting ? (
              <ActivityIndicator size="small" color={COLORS.surface} />
            ) : (
              <Text style={styles.primaryButtonText}>Save Goals</Text>
            )}
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.secondaryButton, pressed && styles.buttonDisabled]}
            onPress={onCancel}
            disabled={submitting}
            accessibilityRole="button"
            accessibilityLabel="Cancel editing goals"
            testID="goal-cancel-button"
          >
            <Text style={styles.secondaryButtonText}>Cancel</Text>
          </Pressable>
        </View>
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
    minHeight: 48,
  },
  inputError: {
    borderColor: COLORS.error,
  },
  hint: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  errorText: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.error,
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
