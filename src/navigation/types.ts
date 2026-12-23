import type { NavigatorScreenParams } from '@react-navigation/native';

export type WorkoutStackParamList = {
  WorkoutHistory: undefined;
  AddWorkout: undefined;
  EditWorkout: { readonly workoutId: string };
};

export type RootTabParamList = {
  Dashboard: undefined;
  Workouts: NavigatorScreenParams<WorkoutStackParamList> | undefined;
  Activity: undefined;
};
