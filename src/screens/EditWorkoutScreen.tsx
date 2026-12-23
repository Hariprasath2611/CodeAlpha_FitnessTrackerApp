import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ErrorState } from '../components/ErrorState';
import { LoadingState } from '../components/LoadingState';
import { ScreenContainer } from '../components/ScreenContainer';
import { WorkoutForm } from '../components/WorkoutForm';
import { COLORS, FONT_SIZE, RADIUS, SPACING } from '../constants/theme';
import { useDatabaseContext } from '../context/DatabaseContext';
import type { WorkoutStackParamList } from '../navigation/types';
import type { CreateWorkoutInput, Workout } from '../types/workout';
import { getErrorMessage } from '../utils/errors';
import { workoutToFormValues } from '../utils/workoutForm';

type EditWorkoutScreenProps = NativeStackScreenProps<WorkoutStackParamList, 'EditWorkout'>;

export function EditWorkoutScreen({ navigation, route }: EditWorkoutScreenProps) {
  const { workoutId } = route.params;
  const { context, notifyWorkoutsChanged } = useDatabaseContext();

  const [workout, setWorkout] = useState<Workout | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);
  const deletingRef = useRef(false);

  const retryLoad = useCallback(() => {
    setReloadToken((current) => current + 1);
  }, []);

  useEffect(() => {
    let active = true;

    async function fetchWorkout(): Promise<void> {
      if (!context) {
        if (active) {
          setLoading(false);
          setLoadError('Database is not initialized.');
        }
        return;
      }

      setLoading(true);
      setNotFound(false);
      setLoadError(null);

      try {
        const record = await context.workoutService.getWorkoutById(workoutId);
        if (!active) {
          return;
        }
        if (!record) {
          setWorkout(null);
          setNotFound(true);
        } else {
          setWorkout(record);
        }
      } catch (error) {
        if (active) {
          setLoadError(getErrorMessage(error, 'Failed to load workout details.'));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void fetchWorkout();

    return () => {
      active = false;
    };
  }, [context, reloadToken, workoutId]);

  const handleUpdate = async (input: CreateWorkoutInput): Promise<void> => {
    if (!context) {
      throw new Error('Database is not initialized.');
    }

    await context.workoutService.updateWorkout(workoutId, {
      name: input.name,
      category: input.category,
      durationMinutes: input.durationMinutes,
      caloriesBurned: input.caloriesBurned,
      workoutDate: input.workoutDate,
      notes: input.notes ?? null,
    });
    notifyWorkoutsChanged();
    navigation.goBack();
  };

  const executeDelete = async (): Promise<void> => {
    if (!context || deletingRef.current) {
      return;
    }

    deletingRef.current = true;
    setDeleting(true);
    setDeleteError(null);

    try {
      const deleted = await context.workoutService.deleteWorkout(workoutId);
      notifyWorkoutsChanged();
      if (!deleted) {
        setNotFound(true);
        return;
      }
      navigation.goBack();
    } catch (error) {
      setDeleteError(getErrorMessage(error, 'Failed to delete workout. Please try again.'));
    } finally {
      deletingRef.current = false;
      setDeleting(false);
    }
  };

  const handleConfirmDelete = (): void => {
    if (deletingRef.current) {
      return;
    }

    Alert.alert(
      'Delete Workout',
      `Are you sure you want to delete "${workout?.name ?? 'this workout'}"? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            void executeDelete();
          },
        },
      ],
    );
  };

  if (loading) {
    return <LoadingState message="Loading workout details..." />;
  }

  if (loadError) {
    return (
      <ErrorState
        title="Could not load workout"
        message={loadError}
        onRetry={retryLoad}
        retryLabel="Retry"
      />
    );
  }

  if (notFound || !workout) {
    return (
      <ErrorState
        title="Workout not found"
        message="This workout may have already been deleted."
        onRetry={() => navigation.goBack()}
        retryLabel="Back to History"
      />
    );
  }

  return (
    <ScreenContainer>
      <WorkoutForm
        initialValues={workoutToFormValues(workout)}
        submitLabel="Save Changes"
        onSubmit={handleUpdate}
        onCancel={() => navigation.goBack()}
        footerSlot={
          <View style={styles.dangerSection}>
            {deleteError ? (
              <Text style={styles.deleteErrorText} accessibilityRole="alert">
                {deleteError}
              </Text>
            ) : null}
            <Pressable
              style={({ pressed }) => [
                styles.deleteButton,
                (pressed || deleting) && styles.buttonDisabled,
              ]}
              onPress={handleConfirmDelete}
              disabled={deleting}
              accessibilityRole="button"
              accessibilityLabel="Delete workout"
              testID="workout-delete-button"
            >
              {deleting ? (
                <ActivityIndicator size="small" color={COLORS.error} />
              ) : (
                <Text style={styles.deleteButtonText}>Delete Workout</Text>
              )}
            </Pressable>
          </View>
        }
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  dangerSection: {
    marginTop: SPACING.md,
    paddingTop: SPACING.lg,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: SPACING.sm,
  },
  deleteErrorText: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.error,
    textAlign: 'center',
  },
  deleteButton: {
    borderWidth: 1,
    borderColor: COLORS.error,
    backgroundColor: COLORS.errorSurface,
    borderRadius: RADIUS.md,
    paddingVertical: SPACING.md,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  deleteButtonText: {
    color: COLORS.error,
    fontSize: FONT_SIZE.md,
    fontWeight: '600',
  },
  buttonDisabled: {
    opacity: 0.65,
  },
});
