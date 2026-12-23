import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { DailyActivityForm } from '../components/DailyActivityForm';
import { ErrorState } from '../components/ErrorState';
import { LoadingState } from '../components/LoadingState';
import { ScreenContainer } from '../components/ScreenContainer';
import { COLORS, FONT_SIZE, RADIUS, SPACING } from '../constants/theme';
import { useDatabaseContext } from '../context/DatabaseContext';
import type { ActivityStackParamList } from '../navigation/types';
import type { CreateDailyActivityInput, DailyActivity } from '../types/activity';
import { activityToFormValues } from '../utils/activityForm';
import { DatabaseError, getErrorMessage } from '../utils/errors';

type EditActivityScreenProps = NativeStackScreenProps<ActivityStackParamList, 'EditActivity'>;

export function EditActivityScreen({ navigation, route }: EditActivityScreenProps) {
  const { activityId } = route.params;
  const { context, notifyActivitiesChanged } = useDatabaseContext();

  const [activity, setActivity] = useState<DailyActivity | null>(null);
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

    async function fetchActivity(): Promise<void> {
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
        const record = await context.dailyActivityService.getActivityById(activityId);
        if (!active) {
          return;
        }
        if (!record) {
          setActivity(null);
          setNotFound(true);
        } else {
          setActivity(record);
        }
      } catch (error) {
        if (active) {
          setLoadError(getErrorMessage(error, 'Failed to load daily activity details.'));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void fetchActivity();

    return () => {
      active = false;
    };
  }, [activityId, context, reloadToken]);

  const handleUpdate = async (input: CreateDailyActivityInput): Promise<void> => {
    if (!context) {
      throw new Error('Database is not initialized.');
    }

    try {
      await context.dailyActivityService.updateActivity(activityId, {
        activityDate: input.activityDate,
        steps: input.steps,
        distanceKm: input.distanceKm,
        caloriesBurned: input.caloriesBurned,
        activeMinutes: input.activeMinutes,
      });
      notifyActivitiesChanged();
      navigation.goBack();
    } catch (error) {
      if (error instanceof DatabaseError && error.dbCode === 'CONSTRAINT_VIOLATION') {
        throw new Error(
          `Another activity record already exists for ${input.activityDate}. Choose a different date.`,
        );
      }
      throw error;
    }
  };

  const executeDelete = async (): Promise<void> => {
    if (!context || deletingRef.current) {
      return;
    }

    deletingRef.current = true;
    setDeleting(true);
    setDeleteError(null);

    try {
      const deleted = await context.dailyActivityService.deleteActivity(activityId);
      notifyActivitiesChanged();
      if (!deleted) {
        setNotFound(true);
        return;
      }
      navigation.goBack();
    } catch (error) {
      setDeleteError(getErrorMessage(error, 'Failed to delete daily activity. Please try again.'));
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
      'Delete Activity',
      `Are you sure you want to delete the activity record for "${activity?.activityDate ?? 'this date'}"? This action cannot be undone.`,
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
    return <LoadingState message="Loading activity details..." />;
  }

  if (loadError) {
    return (
      <ErrorState
        title="Could not load activity"
        message={loadError}
        onRetry={retryLoad}
        retryLabel="Retry"
      />
    );
  }

  if (notFound || !activity) {
    return (
      <ErrorState
        title="Activity record not found"
        message="This daily activity record may have already been deleted."
        onRetry={() => navigation.goBack()}
        retryLabel="Back to Activity"
      />
    );
  }

  return (
    <ScreenContainer>
      <DailyActivityForm
        initialValues={activityToFormValues(activity)}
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
              accessibilityLabel="Delete activity"
              testID="activity-delete-button"
            >
              {deleting ? (
                <ActivityIndicator size="small" color={COLORS.error} />
              ) : (
                <Text style={styles.deleteButtonText}>Delete Activity</Text>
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
