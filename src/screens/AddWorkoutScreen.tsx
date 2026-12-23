import React from 'react';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ScreenContainer } from '../components/ScreenContainer';
import { WorkoutForm } from '../components/WorkoutForm';
import { useDatabaseContext } from '../context/DatabaseContext';
import type { WorkoutStackParamList } from '../navigation/types';
import type { CreateWorkoutInput } from '../types/workout';

type AddWorkoutScreenProps = NativeStackScreenProps<WorkoutStackParamList, 'AddWorkout'>;

export function AddWorkoutScreen({ navigation }: AddWorkoutScreenProps) {
  const { context, notifyWorkoutsChanged } = useDatabaseContext();

  const handleSave = async (input: CreateWorkoutInput): Promise<void> => {
    if (!context) {
      throw new Error('Database is not initialized.');
    }

    await context.workoutService.createWorkout(input);
    notifyWorkoutsChanged();
    navigation.goBack();
  };

  return (
    <ScreenContainer>
      <WorkoutForm
        submitLabel="Save Workout"
        onSubmit={handleSave}
        onCancel={() => navigation.goBack()}
      />
    </ScreenContainer>
  );
}
