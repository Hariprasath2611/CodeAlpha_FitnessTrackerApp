import { isWorkoutCategory } from '../constants/workouts';
import type { CreateWorkoutInput, Workout, WorkoutCategory } from '../types/workout';
import { formatLocalIsoDate } from './date';
import { ValidationError } from './errors';
import { validateCreateWorkoutInput } from './validation';

export interface WorkoutFormValues {
  readonly name: string;
  readonly category: WorkoutCategory;
  readonly durationMinutes: string;
  readonly caloriesBurned: string;
  readonly workoutDate: string;
  readonly notes: string;
}

export type WorkoutFormField =
  | 'name'
  | 'category'
  | 'durationMinutes'
  | 'caloriesBurned'
  | 'workoutDate'
  | 'notes';

export type WorkoutFormErrors = Partial<Record<WorkoutFormField, string>>;

export type WorkoutFormParseResult =
  | { readonly ok: true; readonly data: CreateWorkoutInput }
  | { readonly ok: false; readonly errors: WorkoutFormErrors };

export function createDefaultWorkoutFormValues(): WorkoutFormValues {
  return {
    name: '',
    category: 'cardio',
    durationMinutes: '',
    caloriesBurned: '',
    workoutDate: formatLocalIsoDate(),
    notes: '',
  };
}

export function workoutToFormValues(workout: Workout): WorkoutFormValues {
  return {
    name: workout.name,
    category: workout.category,
    durationMinutes: String(workout.durationMinutes),
    caloriesBurned: String(workout.caloriesBurned),
    workoutDate: workout.workoutDate,
    notes: workout.notes ?? '',
  };
}

function parseNumericField(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return null;
  }
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

/**
 * Parses raw text form inputs and reuses validateCreateWorkoutInput so form
 * validation stays strictly aligned with repository validation rules.
 */
export function validateWorkoutFormValues(values: WorkoutFormValues): WorkoutFormParseResult {
  const errors: WorkoutFormErrors = {};

  if (values.name.trim().length === 0) {
    errors.name = 'Workout name is required.';
  }

  if (!isWorkoutCategory(values.category)) {
    errors.category = 'Please select a valid workout category.';
  }

  const duration = parseNumericField(values.durationMinutes);
  if (duration === null) {
    errors.durationMinutes = 'Duration in minutes is required.';
  } else if (Number.isNaN(duration) || duration <= 0) {
    errors.durationMinutes = 'Duration must be a number greater than 0.';
  }

  const calories = parseNumericField(values.caloriesBurned);
  if (calories === null) {
    errors.caloriesBurned = 'Calories burned is required (enter 0 if unknown).';
  } else if (Number.isNaN(calories) || calories < 0) {
    errors.caloriesBurned = 'Calories burned must be a number greater than or equal to 0.';
  }

  if (values.workoutDate.trim().length === 0) {
    errors.workoutDate = 'Workout date is required (YYYY-MM-DD).';
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  const candidate: CreateWorkoutInput = {
    name: values.name,
    category: values.category,
    durationMinutes: duration ?? 0,
    caloriesBurned: calories ?? 0,
    workoutDate: values.workoutDate,
    notes: values.notes.trim().length > 0 ? values.notes : null,
  };

  try {
    const normalized = validateCreateWorkoutInput(candidate);
    return {
      ok: true,
      data: {
        name: normalized.name,
        category: normalized.category,
        durationMinutes: normalized.durationMinutes,
        caloriesBurned: normalized.caloriesBurned,
        workoutDate: normalized.workoutDate,
        notes: normalized.notes,
      },
    };
  } catch (error) {
    if (error instanceof ValidationError) {
      const mapped: WorkoutFormErrors = {};
      for (const issue of error.issues) {
        switch (issue.field) {
          case 'name':
          case 'category':
          case 'durationMinutes':
          case 'caloriesBurned':
          case 'workoutDate':
          case 'notes':
            mapped[issue.field] = issue.message;
            break;
        }
      }
      return { ok: false, errors: mapped };
    }
    throw error;
  }
}
