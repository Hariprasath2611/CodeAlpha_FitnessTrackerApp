import type { CreateDailyActivityInput, DailyActivity } from '../types/activity';
import { formatLocalIsoDate } from './date';
import { ValidationError } from './errors';
import { validateCreateDailyActivityInput } from './validation';

const STRICT_INTEGER_PATTERN = /^-?\d+$/;
const STRICT_DECIMAL_PATTERN = /^-?\d+(\.\d+)?$/;

export interface DailyActivityFormValues {
  readonly activityDate: string;
  readonly steps: string;
  readonly distanceKm: string;
  readonly caloriesBurned: string;
  readonly activeMinutes: string;
}

export type DailyActivityFormField =
  | 'activityDate'
  | 'steps'
  | 'distanceKm'
  | 'caloriesBurned'
  | 'activeMinutes';

export type DailyActivityFormErrors = Partial<Record<DailyActivityFormField, string>>;

export type DailyActivityFormParseResult =
  | { readonly ok: true; readonly data: CreateDailyActivityInput }
  | { readonly ok: false; readonly errors: DailyActivityFormErrors };

export function createDefaultActivityFormValues(
  date: string = formatLocalIsoDate(),
): DailyActivityFormValues {
  return {
    activityDate: date,
    steps: '',
    distanceKm: '',
    caloriesBurned: '',
    activeMinutes: '',
  };
}

export function activityToFormValues(activity: DailyActivity): DailyActivityFormValues {
  return {
    activityDate: activity.activityDate,
    steps: String(activity.steps),
    distanceKm: String(activity.distanceKm),
    caloriesBurned: String(activity.caloriesBurned),
    activeMinutes: String(activity.activeMinutes),
  };
}

function parseStrictInteger(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return null;
  }
  if (!STRICT_INTEGER_PATTERN.test(trimmed)) {
    return Number.NaN;
  }
  const parsed = Number(trimmed);
  return Number.isSafeInteger(parsed) ? parsed : Number.NaN;
}

function parseStrictDecimal(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return null;
  }
  if (!STRICT_DECIMAL_PATTERN.test(trimmed)) {
    return Number.NaN;
  }
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

/**
 * Parses raw text inputs and delegates final domain validation to
 * validateCreateDailyActivityInput so UI and repository rules stay aligned.
 */
export function validateDailyActivityFormValues(
  values: DailyActivityFormValues,
): DailyActivityFormParseResult {
  const errors: DailyActivityFormErrors = {};

  if (values.activityDate.trim().length === 0) {
    errors.activityDate = 'Activity date is required (YYYY-MM-DD).';
  }

  const steps = parseStrictInteger(values.steps);
  if (steps === null) {
    errors.steps = 'Steps is required (enter 0 if none).';
  } else if (Number.isNaN(steps) || !Number.isInteger(steps) || steps < 0) {
    errors.steps = 'Steps must be a whole number greater than or equal to 0.';
  }

  const distanceKm = parseStrictDecimal(values.distanceKm);
  if (distanceKm === null) {
    errors.distanceKm = 'Distance in km is required (enter 0 if none).';
  } else if (Number.isNaN(distanceKm) || !Number.isFinite(distanceKm) || distanceKm < 0) {
    errors.distanceKm = 'Distance must be a valid number greater than or equal to 0.';
  }

  const caloriesBurned = parseStrictDecimal(values.caloriesBurned);
  if (caloriesBurned === null) {
    errors.caloriesBurned = 'Calories burned is required (enter 0 if none).';
  } else if (
    Number.isNaN(caloriesBurned) ||
    !Number.isFinite(caloriesBurned) ||
    caloriesBurned < 0
  ) {
    errors.caloriesBurned = 'Calories burned must be a valid number greater than or equal to 0.';
  }

  const activeMinutes = parseStrictInteger(values.activeMinutes);
  if (activeMinutes === null) {
    errors.activeMinutes = 'Active minutes is required (enter 0 if none).';
  } else if (Number.isNaN(activeMinutes) || !Number.isInteger(activeMinutes) || activeMinutes < 0) {
    errors.activeMinutes = 'Active minutes must be a whole number greater than or equal to 0.';
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  const candidate: CreateDailyActivityInput = {
    activityDate: values.activityDate,
    steps: steps ?? 0,
    distanceKm: distanceKm ?? 0,
    caloriesBurned: caloriesBurned ?? 0,
    activeMinutes: activeMinutes ?? 0,
  };

  try {
    const normalized = validateCreateDailyActivityInput(candidate);
    return {
      ok: true,
      data: {
        activityDate: normalized.activityDate,
        steps: normalized.steps,
        distanceKm: normalized.distanceKm,
        caloriesBurned: normalized.caloriesBurned,
        activeMinutes: normalized.activeMinutes,
      },
    };
  } catch (error) {
    if (error instanceof ValidationError) {
      const mapped: DailyActivityFormErrors = {};
      for (const issue of error.issues) {
        switch (issue.field) {
          case 'activityDate':
          case 'steps':
          case 'distanceKm':
          case 'caloriesBurned':
          case 'activeMinutes':
            mapped[issue.field] = issue.message;
            break;
        }
      }
      return { ok: false, errors: mapped };
    }
    throw error;
  }
}
