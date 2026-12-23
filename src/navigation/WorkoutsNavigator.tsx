import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { COLORS, FONT_SIZE } from '../constants/theme';
import { AddWorkoutScreen } from '../screens/AddWorkoutScreen';
import { EditWorkoutScreen } from '../screens/EditWorkoutScreen';
import { WorkoutsScreen } from '../screens/WorkoutsScreen';
import type { WorkoutStackParamList } from './types';

const Stack = createNativeStackNavigator<WorkoutStackParamList>();

export function WorkoutsNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: COLORS.surface,
        },
        headerTitleStyle: {
          fontSize: FONT_SIZE.lg,
          fontWeight: '600',
          color: COLORS.text,
        },
        headerTintColor: COLORS.primary,
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen
        name="WorkoutHistory"
        component={WorkoutsScreen}
        options={{ title: 'Workouts' }}
      />
      <Stack.Screen
        name="AddWorkout"
        component={AddWorkoutScreen}
        options={{ title: 'Add Workout' }}
      />
      <Stack.Screen
        name="EditWorkout"
        component={EditWorkoutScreen}
        options={{ title: 'Edit Workout' }}
      />
    </Stack.Navigator>
  );
}
