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
import { WORKOUT_CATEGORIES, WORKOUT_CATEGORY_LABELS } from '../constants/workouts';
import type { CreateWorkoutInput, WorkoutCategory } from '../types/workout';
import { getErrorMessage } from '../utils/errors';
import {
  createDefaultWorkoutFormValues,
  validateWorkoutFormValues,
  type WorkoutFormErrors,
  type WorkoutFormField,
  type WorkoutFormValues,
} from '../utils/workoutForm';

interface WorkoutFormProps {
  readonly initialValues?: WorkoutFormValues;
  readonly submitLabel: string;
  readonly onSubmit: (input: CreateWorkoutInput) => Promise<void>;
  readonly onCancel: () => void;
  readonly footerSlot?: React.ReactNode;
}

export function WorkoutForm({
  initialValues,
  submitLabel,
  onSubmit,
  onCancel,
  footerSlot,
}: WorkoutFormProps) {
  const [values, setValues] = useState<WorkoutFormValues>(
    initialValues ?? createDefaultWorkoutFormValues(),
  );
  const [errors, setErrors] = useState<WorkoutFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const updateField = (field: WorkoutFormField, nextValue: string): void => {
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

  const selectCategory = (category: WorkoutCategory): void => {
    setValues((current) => ({ ...current, category }));
    if (errors.category) {
      setErrors((current) => {
        const copy = { ...current };
        delete copy.category;
        return copy;
      });
    }
  };

  const handleSubmit = async (): Promise<void> => {
    if (submittingRef.current) {
      return;
    }

    const parsed = validateWorkoutFormValues(values);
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
      setSubmitError(getErrorMessage(error, 'Failed to save workout. Please try again.'));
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
          <Text style={styles.label}>Workout Name *</Text>
          <TextInput
            style={[styles.input, errors.name && styles.inputError]}
            value={values.name}
            onChangeText={(text) => updateField('name', text)}
            placeholder="e.g., Morning Run"
            placeholderTextColor={COLORS.textMuted}
            editable={!submitting}
            returnKeyType="next"
            accessibilityLabel="Workout name"
            testID="workout-name-input"
          />
          {errors.name ? <Text style={styles.errorText}>{errors.name}</Text> : null}
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Category *</Text>
          <View style={styles.categoryGrid}>
            {WORKOUT_CATEGORIES.map((category) => {
              const selected = values.category === category;
              return (
                <Pressable
                  key={category}
                  style={[styles.chip, selected && styles.chipSelected]}
                  onPress={() => selectCategory(category)}
                  disabled={submitting}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  testID={`category-chip-${category}`}
                >
                  <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                    {WORKOUT_CATEGORY_LABELS[category]}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {errors.category ? <Text style={styles.errorText}>{errors.category}</Text> : null}
        </View>

        <View style={styles.row}>
          <View style={[styles.fieldGroup, styles.half]}>
            <Text style={styles.label}>Duration (min) *</Text>
            <TextInput
              style={[styles.input, errors.durationMinutes && styles.inputError]}
              value={values.durationMinutes}
              onChangeText={(text) => updateField('durationMinutes', text)}
              placeholder="30"
              placeholderTextColor={COLORS.textMuted}
              keyboardType="decimal-pad"
              editable={!submitting}
              accessibilityLabel="Duration in minutes"
              testID="workout-duration-input"
            />
            {errors.durationMinutes ? (
              <Text style={styles.errorText}>{errors.durationMinutes}</Text>
            ) : null}
          </View>

          <View style={[styles.fieldGroup, styles.half]}>
            <Text style={styles.label}>Calories (kcal) *</Text>
            <TextInput
              style={[styles.input, errors.caloriesBurned && styles.inputError]}
              value={values.caloriesBurned}
              onChangeText={(text) => updateField('caloriesBurned', text)}
              placeholder="250"
              placeholderTextColor={COLORS.textMuted}
              keyboardType="decimal-pad"
              editable={!submitting}
              accessibilityLabel="Calories burned"
              testID="workout-calories-input"
            />
            {errors.caloriesBurned ? (
              <Text style={styles.errorText}>{errors.caloriesBurned}</Text>
            ) : null}
          </View>
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Workout Date (YYYY-MM-DD) *</Text>
          <TextInput
            style={[styles.input, errors.workoutDate && styles.inputError]}
            value={values.workoutDate}
            onChangeText={(text) => updateField('workoutDate', text)}
            placeholder="2026-12-23"
            placeholderTextColor={COLORS.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
            editable={!submitting}
            accessibilityLabel="Workout date"
            testID="workout-date-input"
          />
          {errors.workoutDate ? <Text style={styles.errorText}>{errors.workoutDate}</Text> : null}
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Notes (optional)</Text>
          <TextInput
            style={[styles.input, styles.notesInput, errors.notes && styles.inputError]}
            value={values.notes}
            onChangeText={(text) => updateField('notes', text)}
            placeholder="Add distance, pace, sets, or how you felt"
            placeholderTextColor={COLORS.textMuted}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
            editable={!submitting}
            accessibilityLabel="Workout notes"
            testID="workout-notes-input"
          />
          {errors.notes ? <Text style={styles.errorText}>{errors.notes}</Text> : null}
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
            accessibilityLabel={submitLabel}
            testID="workout-submit-button"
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
            testID="workout-cancel-button"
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
  notesInput: {
    minHeight: 88,
  },
  inputError: {
    borderColor: COLORS.error,
  },
  errorText: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.error,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  chip: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs + 2,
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
  row: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  half: {
    flex: 1,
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
