import type { Workout } from '../types/workout';

export interface WorkoutSummary {
  readonly totalWorkouts: number;
  readonly totalDurationMinutes: number;
  readonly totalCaloriesBurned: number;
  readonly mostRecentWorkout: Workout | null;
}

/**
 * Computes summary metrics strictly from real persisted Workout records.
 */
export function computeWorkoutSummary(workouts: readonly Workout[]): WorkoutSummary {
  if (workouts.length === 0) {
    return {
      totalWorkouts: 0,
      totalDurationMinutes: 0,
      totalCaloriesBurned: 0,
      mostRecentWorkout: null,
    };
  }

  let totalDurationMinutes = 0;
  let totalCaloriesBurned = 0;
  let mostRecentWorkout = workouts[0];

  for (const workout of workouts) {
    totalDurationMinutes += workout.durationMinutes;
    totalCaloriesBurned += workout.caloriesBurned;

    if (
      workout.workoutDate > mostRecentWorkout.workoutDate ||
      (workout.workoutDate === mostRecentWorkout.workoutDate &&
        workout.createdAt > mostRecentWorkout.createdAt)
    ) {
      mostRecentWorkout = workout;
    }
  }

  return {
    totalWorkouts: workouts.length,
    totalDurationMinutes,
    totalCaloriesBurned,
    mostRecentWorkout,
  };
}

export function formatDuration(minutes: number): string {
  if (Number.isInteger(minutes)) {
    return `${minutes} min`;
  }
  return `${minutes.toFixed(1)} min`;
}

export function formatCalories(calories: number): string {
  if (Number.isInteger(calories)) {
    return `${calories} kcal`;
  }
  return `${calories.toFixed(1)} kcal`;
}
