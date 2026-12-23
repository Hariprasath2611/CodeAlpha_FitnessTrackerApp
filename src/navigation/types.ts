import type { NavigatorScreenParams } from '@react-navigation/native';

export type WorkoutStackParamList = {
  WorkoutHistory: undefined;
  AddWorkout: undefined;
  EditWorkout: { readonly workoutId: string };
};

export type ActivityStackParamList = {
  ActivityHistory: undefined;
  AddActivity: undefined;
  EditActivity: { readonly activityId: string };
};

export type SettingsStackParamList = {
  SettingsHome: undefined;
  Goals: undefined;
};

export type RootTabParamList = {
  Dashboard: undefined;
  Workouts: NavigatorScreenParams<WorkoutStackParamList> | undefined;
  Activity: NavigatorScreenParams<ActivityStackParamList> | undefined;
  Progress: undefined;
  Settings: NavigatorScreenParams<SettingsStackParamList> | undefined;
};
