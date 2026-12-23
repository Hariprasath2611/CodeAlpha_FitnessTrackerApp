import { isWorkoutCategory } from '../constants/workouts';
import type {
  ActivityDateRange,
  CreateDailyActivityInput,
  CreateWorkoutInput,
  UpdateDailyActivityInput,
  UpdateWorkoutInput,
  WorkoutCategory,
  WorkoutQueryOptions,
} from '../types';
import { isValidIsoDate } from './date';
import { ValidationError, type ValidationIssue } from './errors';

const MAX_WORKOUT_NAME_LENGTH = 120;
const MAX_NOTES_LENGTH = 1000;
const MAX_ID_LENGTH = 128;

export interface NormalizedCreateWorkout {
  readonly id?: string;
  readonly name: string;
  readonly category: WorkoutCategory;
  readonly durationMinutes: number;
  readonly caloriesBurned: number;
  readonly workoutDate: string;
  readonly notes: string | null;
}

export interface NormalizedUpdateWorkout {
  readonly name?: string;
  readonly category?: WorkoutCategory;
  readonly durationMinutes?: number;
  readonly caloriesBurned?: number;
  readonly workoutDate?: string;
  readonly notes?: string | null;
}

export interface NormalizedCreateDailyActivity {
  readonly id?: string;
  readonly activityDate: string;
  readonly steps: number;
  readonly distanceKm: number;
  readonly caloriesBurned: number;
  readonly activeMinutes: number;
}

export interface NormalizedUpdateDailyActivity {
  readonly activityDate?: string;
  readonly steps?: number;
  readonly distanceKm?: number;
  readonly caloriesBurned?: number;
  readonly activeMinutes?: number;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function validateIdValue(id: string, field: string, issues: ValidationIssue[]): string {
  const trimmed = id.trim();
  if (trimmed.length === 0) {
    issues.push({ field, message: `${field} must not be empty.` });
  } else if (trimmed.length > MAX_ID_LENGTH) {
    issues.push({ field, message: `${field} must not exceed ${MAX_ID_LENGTH} characters.` });
  }
  return trimmed;
}

function validateNotes(notes: string | null | undefined, issues: ValidationIssue[]): string | null {
  if (notes === null || notes === undefined) {
    return null;
  }
  const trimmed = notes.trim();
  if (trimmed.length === 0) {
    return null;
  }
  if (trimmed.length > MAX_NOTES_LENGTH) {
    issues.push({
      field: 'notes',
      message: `Notes must not exceed ${MAX_NOTES_LENGTH} characters.`,
    });
  }
  return trimmed;
}

export function validateIdentifier(id: string, field = 'id'): string {
  const issues: ValidationIssue[] = [];
  const normalized = validateIdValue(id, field, issues);
  if (issues.length > 0) {
    throw new ValidationError(issues[0].message, issues);
  }
  return normalized;
}

export function validateIsoDateField(date: string, field: string): string {
  const trimmed = date.trim();
  if (!isValidIsoDate(trimmed)) {
    throw new ValidationError(`${field} must be a valid date in YYYY-MM-DD format.`, [
      { field, message: 'Expected valid calendar date in YYYY-MM-DD format.' },
    ]);
  }
  return trimmed;
}

export function validateDateRange(range: ActivityDateRange): ActivityDateRange {
  const issues: ValidationIssue[] = [];
  const startDate = range.startDate.trim();
  const endDate = range.endDate.trim();

  if (!isValidIsoDate(startDate)) {
    issues.push({ field: 'startDate', message: 'startDate must be a valid YYYY-MM-DD date.' });
  }
  if (!isValidIsoDate(endDate)) {
    issues.push({ field: 'endDate', message: 'endDate must be a valid YYYY-MM-DD date.' });
  }
  if (issues.length === 0 && startDate > endDate) {
    issues.push({
      field: 'dateRange',
      message: 'startDate must be earlier than or equal to endDate.',
    });
  }

  if (issues.length > 0) {
    throw new ValidationError(issues[0].message, issues);
  }

  return { startDate, endDate };
}

export function validateCreateWorkoutInput(input: CreateWorkoutInput): NormalizedCreateWorkout {
  const issues: ValidationIssue[] = [];

  let normalizedId: string | undefined;
  if (input.id !== undefined) {
    normalizedId = validateIdValue(input.id, 'id', issues);
  }

  const name = input.name.trim();
  if (name.length === 0) {
    issues.push({ field: 'name', message: 'Workout name is required.' });
  } else if (name.length > MAX_WORKOUT_NAME_LENGTH) {
    issues.push({
      field: 'name',
      message: `Workout name must not exceed ${MAX_WORKOUT_NAME_LENGTH} characters.`,
    });
  }

  if (!isWorkoutCategory(input.category)) {
    issues.push({ field: 'category', message: 'Workout category is not supported.' });
  }

  if (!isFiniteNumber(input.durationMinutes) || input.durationMinutes <= 0) {
    issues.push({
      field: 'durationMinutes',
      message: 'Duration must be a finite number greater than 0.',
    });
  }

  if (!isFiniteNumber(input.caloriesBurned) || input.caloriesBurned < 0) {
    issues.push({
      field: 'caloriesBurned',
      message: 'Calories burned must be a finite number greater than or equal to 0.',
    });
  }

  const workoutDate = input.workoutDate.trim();
  if (!isValidIsoDate(workoutDate)) {
    issues.push({
      field: 'workoutDate',
      message: 'Workout date must be a valid date in YYYY-MM-DD format.',
    });
  }

  const notes = validateNotes(input.notes, issues);

  if (issues.length > 0) {
    throw new ValidationError(issues[0].message, issues);
  }

  return {
    id: normalizedId,
    name,
    category: input.category,
    durationMinutes: input.durationMinutes,
    caloriesBurned: input.caloriesBurned,
    workoutDate,
    notes,
  };
}

export function validateUpdateWorkoutInput(input: UpdateWorkoutInput): NormalizedUpdateWorkout {
  const issues: ValidationIssue[] = [];
  const normalized: {
    name?: string;
    category?: WorkoutCategory;
    durationMinutes?: number;
    caloriesBurned?: number;
    workoutDate?: string;
    notes?: string | null;
  } = {};

  if (input.name !== undefined) {
    const trimmed = input.name.trim();
    if (trimmed.length === 0) {
      issues.push({ field: 'name', message: 'Workout name must not be empty.' });
    } else if (trimmed.length > MAX_WORKOUT_NAME_LENGTH) {
      issues.push({
        field: 'name',
        message: `Workout name must not exceed ${MAX_WORKOUT_NAME_LENGTH} characters.`,
      });
    } else {
      normalized.name = trimmed;
    }
  }

  if (input.category !== undefined) {
    if (!isWorkoutCategory(input.category)) {
      issues.push({ field: 'category', message: 'Workout category is not supported.' });
    } else {
      normalized.category = input.category;
    }
  }

  if (input.durationMinutes !== undefined) {
    if (!isFiniteNumber(input.durationMinutes) || input.durationMinutes <= 0) {
      issues.push({
        field: 'durationMinutes',
        message: 'Duration must be a finite number greater than 0.',
      });
    } else {
      normalized.durationMinutes = input.durationMinutes;
    }
  }

  if (input.caloriesBurned !== undefined) {
    if (!isFiniteNumber(input.caloriesBurned) || input.caloriesBurned < 0) {
      issues.push({
        field: 'caloriesBurned',
        message: 'Calories burned must be a finite number greater than or equal to 0.',
      });
    } else {
      normalized.caloriesBurned = input.caloriesBurned;
    }
  }

  if (input.workoutDate !== undefined) {
    const trimmedDate = input.workoutDate.trim();
    if (!isValidIsoDate(trimmedDate)) {
      issues.push({
        field: 'workoutDate',
        message: 'Workout date must be a valid date in YYYY-MM-DD format.',
      });
    } else {
      normalized.workoutDate = trimmedDate;
    }
  }

  if (input.notes !== undefined) {
    normalized.notes = validateNotes(input.notes, issues);
  }

  if (issues.length > 0) {
    throw new ValidationError(issues[0].message, issues);
  }

  if (Object.keys(normalized).length === 0) {
    throw new ValidationError('At least one workout field must be provided for update.', [
      { field: 'update', message: 'No fields provided.' },
    ]);
  }

  return normalized;
}

export function validateWorkoutQueryOptions(options: WorkoutQueryOptions = {}): WorkoutQueryOptions {
  const issues: ValidationIssue[] = [];

  if (options.category !== undefined && !isWorkoutCategory(options.category)) {
    issues.push({ field: 'category', message: 'Workout category filter is not supported.' });
  }

  if (options.startDate !== undefined && !isValidIsoDate(options.startDate)) {
    issues.push({ field: 'startDate', message: 'startDate must be a valid YYYY-MM-DD date.' });
  }

  if (options.endDate !== undefined && !isValidIsoDate(options.endDate)) {
    issues.push({ field: 'endDate', message: 'endDate must be a valid YYYY-MM-DD date.' });
  }

  if (
    options.startDate !== undefined &&
    options.endDate !== undefined &&
    isValidIsoDate(options.startDate) &&
    isValidIsoDate(options.endDate) &&
    options.startDate > options.endDate
  ) {
    issues.push({
      field: 'dateRange',
      message: 'startDate must be earlier than or equal to endDate.',
    });
  }

  if (
    options.limit !== undefined &&
    (!Number.isInteger(options.limit) || options.limit <= 0)
  ) {
    issues.push({ field: 'limit', message: 'limit must be a positive integer.' });
  }

  if (
    options.offset !== undefined &&
    (!Number.isInteger(options.offset) || options.offset < 0)
  ) {
    issues.push({ field: 'offset', message: 'offset must be a non-negative integer.' });
  }

  if (issues.length > 0) {
    throw new ValidationError(issues[0].message, issues);
  }

  return options;
}

export function validateCreateDailyActivityInput(
  input: CreateDailyActivityInput,
): NormalizedCreateDailyActivity {
  const issues: ValidationIssue[] = [];

  let normalizedId: string | undefined;
  if (input.id !== undefined) {
    normalizedId = validateIdValue(input.id, 'id', issues);
  }

  const activityDate = input.activityDate.trim();
  if (!isValidIsoDate(activityDate)) {
    issues.push({
      field: 'activityDate',
      message: 'Activity date must be a valid date in YYYY-MM-DD format.',
    });
  }

  if (!Number.isInteger(input.steps) || input.steps < 0) {
    issues.push({
      field: 'steps',
      message: 'Steps must be an integer greater than or equal to 0.',
    });
  }

  if (!isFiniteNumber(input.distanceKm) || input.distanceKm < 0) {
    issues.push({
      field: 'distanceKm',
      message: 'Distance must be a finite number greater than or equal to 0.',
    });
  }

  if (!isFiniteNumber(input.caloriesBurned) || input.caloriesBurned < 0) {
    issues.push({
      field: 'caloriesBurned',
      message: 'Calories burned must be a finite number greater than or equal to 0.',
    });
  }

  if (!Number.isInteger(input.activeMinutes) || input.activeMinutes < 0) {
    issues.push({
      field: 'activeMinutes',
      message: 'Active minutes must be an integer greater than or equal to 0.',
    });
  }

  if (issues.length > 0) {
    throw new ValidationError(issues[0].message, issues);
  }

  return {
    id: normalizedId,
    activityDate,
    steps: input.steps,
    distanceKm: input.distanceKm,
    caloriesBurned: input.caloriesBurned,
    activeMinutes: input.activeMinutes,
  };
}

export function validateUpdateDailyActivityInput(
  input: UpdateDailyActivityInput,
): NormalizedUpdateDailyActivity {
  const issues: ValidationIssue[] = [];
  const normalized: {
    activityDate?: string;
    steps?: number;
    distanceKm?: number;
    caloriesBurned?: number;
    activeMinutes?: number;
  } = {};

  if (input.activityDate !== undefined) {
    const trimmedDate = input.activityDate.trim();
    if (!isValidIsoDate(trimmedDate)) {
      issues.push({
        field: 'activityDate',
        message: 'Activity date must be a valid date in YYYY-MM-DD format.',
      });
    } else {
      normalized.activityDate = trimmedDate;
    }
  }

  if (input.steps !== undefined) {
    if (!Number.isInteger(input.steps) || input.steps < 0) {
      issues.push({
        field: 'steps',
        message: 'Steps must be an integer greater than or equal to 0.',
      });
    } else {
      normalized.steps = input.steps;
    }
  }

  if (input.distanceKm !== undefined) {
    if (!isFiniteNumber(input.distanceKm) || input.distanceKm < 0) {
      issues.push({
        field: 'distanceKm',
        message: 'Distance must be a finite number greater than or equal to 0.',
      });
    } else {
      normalized.distanceKm = input.distanceKm;
    }
  }

  if (input.caloriesBurned !== undefined) {
    if (!isFiniteNumber(input.caloriesBurned) || input.caloriesBurned < 0) {
      issues.push({
        field: 'caloriesBurned',
        message: 'Calories burned must be a finite number greater than or equal to 0.',
      });
    } else {
      normalized.caloriesBurned = input.caloriesBurned;
    }
  }

  if (input.activeMinutes !== undefined) {
    if (!Number.isInteger(input.activeMinutes) || input.activeMinutes < 0) {
      issues.push({
        field: 'activeMinutes',
        message: 'Active minutes must be an integer greater than or equal to 0.',
      });
    } else {
      normalized.activeMinutes = input.activeMinutes;
    }
  }

  if (issues.length > 0) {
    throw new ValidationError(issues[0].message, issues);
  }

  if (Object.keys(normalized).length === 0) {
    throw new ValidationError('At least one activity field must be provided for update.', [
      { field: 'update', message: 'No fields provided.' },
    ]);
  }

  return normalized;
}
