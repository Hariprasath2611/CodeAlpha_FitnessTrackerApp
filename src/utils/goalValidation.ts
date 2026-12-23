import { GOAL_LIMITS } from '../constants/goals';
import type { FitnessGoals, UpdateFitnessGoalsInput } from '../types/goals';
import { ValidationError, type ValidationIssue } from './errors';

const STRICT_INTEGER_PATTERN = /^-?\d+$/;

export interface GoalFormValues {
  readonly dailySteps: string;
  readonly dailyActiveMinutes: string;
  readonly weeklyWorkouts: string;
}

export type GoalFormField = keyof GoalFormValues;
export type GoalFormErrors = Partial<Record<GoalFormField, string>>;

export type GoalFormParseResult =
  | { readonly ok: true; readonly data: UpdateFitnessGoalsInput }
  | { readonly ok: false; readonly errors: GoalFormErrors };

export function goalsToFormValues(goals: FitnessGoals): GoalFormValues {
  return {
    dailySteps: String(goals.dailySteps),
    dailyActiveMinutes: String(goals.dailyActiveMinutes),
    weeklyWorkouts: String(goals.weeklyWorkouts),
  };
}

function validateGoalInteger(
  value: unknown,
  field: GoalFormField,
  label: string,
  min: number,
  max: number,
  issues: ValidationIssue[],
): void {
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    issues.push({ field, message: `${label} must be a whole number.` });
    return;
  }
  if (value < min) {
    issues.push({ field, message: `${label} must be at least ${min}.` });
    return;
  }
  if (value > max) {
    issues.push({ field, message: `${label} must not exceed ${max.toLocaleString('en-US')}.` });
  }
}

export function validateFitnessGoalsInput(
  input: UpdateFitnessGoalsInput,
): UpdateFitnessGoalsInput {
  const issues: ValidationIssue[] = [];

  validateGoalInteger(
    input.dailySteps,
    'dailySteps',
    'Daily step goal',
    GOAL_LIMITS.dailySteps.min,
    GOAL_LIMITS.dailySteps.max,
    issues,
  );
  validateGoalInteger(
    input.dailyActiveMinutes,
    'dailyActiveMinutes',
    'Daily active-minutes goal',
    GOAL_LIMITS.dailyActiveMinutes.min,
    GOAL_LIMITS.dailyActiveMinutes.max,
    issues,
  );
  validateGoalInteger(
    input.weeklyWorkouts,
    'weeklyWorkouts',
    'Weekly workout goal',
    GOAL_LIMITS.weeklyWorkouts.min,
    GOAL_LIMITS.weeklyWorkouts.max,
    issues,
  );

  if (issues.length > 0) {
    throw new ValidationError(issues[0].message, issues);
  }

  return {
    dailySteps: input.dailySteps,
    dailyActiveMinutes: input.dailyActiveMinutes,
    weeklyWorkouts: input.weeklyWorkouts,
  };
}

function parseStrictGoalInt(raw: string): number | null {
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

export function validateGoalFormValues(values: GoalFormValues): GoalFormParseResult {
  const errors: GoalFormErrors = {};

  const dailySteps = parseStrictGoalInt(values.dailySteps);
  if (dailySteps === null) {
    errors.dailySteps = 'Daily step goal is required.';
  } else if (Number.isNaN(dailySteps)) {
    errors.dailySteps = 'Daily step goal must be a positive whole number.';
  } else if (dailySteps < GOAL_LIMITS.dailySteps.min) {
    errors.dailySteps = `Daily step goal must be at least ${GOAL_LIMITS.dailySteps.min}.`;
  } else if (dailySteps > GOAL_LIMITS.dailySteps.max) {
    errors.dailySteps = `Daily step goal must not exceed ${GOAL_LIMITS.dailySteps.max.toLocaleString('en-US')}.`;
  }

  const dailyActiveMinutes = parseStrictGoalInt(values.dailyActiveMinutes);
  if (dailyActiveMinutes === null) {
    errors.dailyActiveMinutes = 'Daily active-minutes goal is required.';
  } else if (Number.isNaN(dailyActiveMinutes)) {
    errors.dailyActiveMinutes = 'Daily active-minutes goal must be a positive whole number.';
  } else if (dailyActiveMinutes < GOAL_LIMITS.dailyActiveMinutes.min) {
    errors.dailyActiveMinutes = `Daily active-minutes goal must be at least ${GOAL_LIMITS.dailyActiveMinutes.min}.`;
  } else if (dailyActiveMinutes > GOAL_LIMITS.dailyActiveMinutes.max) {
    errors.dailyActiveMinutes = `Daily active-minutes goal must not exceed ${GOAL_LIMITS.dailyActiveMinutes.max.toLocaleString('en-US')}.`;
  }

  const weeklyWorkouts = parseStrictGoalInt(values.weeklyWorkouts);
  if (weeklyWorkouts === null) {
    errors.weeklyWorkouts = 'Weekly workout goal is required.';
  } else if (Number.isNaN(weeklyWorkouts)) {
    errors.weeklyWorkouts = 'Weekly workout goal must be a positive whole number.';
  } else if (weeklyWorkouts < GOAL_LIMITS.weeklyWorkouts.min) {
    errors.weeklyWorkouts = `Weekly workout goal must be at least ${GOAL_LIMITS.weeklyWorkouts.min}.`;
  } else if (weeklyWorkouts > GOAL_LIMITS.weeklyWorkouts.max) {
    errors.weeklyWorkouts = `Weekly workout goal must not exceed ${GOAL_LIMITS.weeklyWorkouts.max.toLocaleString('en-US')}.`;
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    data: validateFitnessGoalsInput({
      dailySteps: dailySteps ?? 0,
      dailyActiveMinutes: dailyActiveMinutes ?? 0,
      weeklyWorkouts: weeklyWorkouts ?? 0,
    }),
  };
}
