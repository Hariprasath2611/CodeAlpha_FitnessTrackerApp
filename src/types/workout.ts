export type WorkoutCategory =
  | 'cardio'
  | 'strength'
  | 'flexibility'
  | 'sports'
  | 'hiit'
  | 'walking'
  | 'cycling'
  | 'other';

export interface Workout {
  readonly id: string;
  readonly name: string;
  readonly category: WorkoutCategory;
  readonly durationMinutes: number;
  readonly caloriesBurned: number;
  readonly workoutDate: string;
  readonly notes: string | null;
  readonly createdAt: string;
}

export interface CreateWorkoutInput {
  readonly id?: string;
  readonly name: string;
  readonly category: WorkoutCategory;
  readonly durationMinutes: number;
  readonly caloriesBurned: number;
  readonly workoutDate: string;
  readonly notes?: string | null;
}

export interface UpdateWorkoutInput {
  readonly name?: string;
  readonly category?: WorkoutCategory;
  readonly durationMinutes?: number;
  readonly caloriesBurned?: number;
  readonly workoutDate?: string;
  readonly notes?: string | null;
}

export interface WorkoutRow {
  readonly id: string;
  readonly name: string;
  readonly category: string;
  readonly duration_minutes: number;
  readonly calories_burned: number;
  readonly workout_date: string;
  readonly notes: string | null;
  readonly created_at: string;
}

export interface WorkoutQueryOptions {
  readonly category?: WorkoutCategory;
  readonly startDate?: string;
  readonly endDate?: string;
  readonly limit?: number;
  readonly offset?: number;
}
