import type { WorkoutCategory } from '../types/workout';

export const WORKOUT_CATEGORIES: readonly WorkoutCategory[] = [
  'cardio',
  'strength',
  'flexibility',
  'sports',
  'hiit',
  'walking',
  'cycling',
  'other',
];

export const WORKOUT_CATEGORY_LABELS: Readonly<Record<WorkoutCategory, string>> = {
  cardio: 'Cardio',
  strength: 'Strength',
  flexibility: 'Flexibility',
  sports: 'Sports',
  hiit: 'HIIT',
  walking: 'Walking',
  cycling: 'Cycling',
  other: 'Other',
};

export function isWorkoutCategory(value: string): value is WorkoutCategory {
  return WORKOUT_CATEGORIES.some((category) => category === value);
}
