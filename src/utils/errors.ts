import type { DatabaseErrorCode } from '../types/database';

export interface ValidationIssue {
  readonly field: string;
  readonly message: string;
}

export class AppError extends Error {
  public readonly code: string;
  public readonly cause?: unknown;

  constructor(code: string, message: string, cause?: unknown) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.cause = cause;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class ValidationError extends AppError {
  public readonly issues: readonly ValidationIssue[];

  constructor(message: string, issues: readonly ValidationIssue[] = []) {
    super('VALIDATION_ERROR', message);
    this.name = 'ValidationError';
    this.issues = issues;
  }
}

export class DatabaseError extends AppError {
  public readonly dbCode: DatabaseErrorCode;

  constructor(dbCode: DatabaseErrorCode, message: string, cause?: unknown) {
    super(dbCode, message, cause);
    this.name = 'DatabaseError';
    this.dbCode = dbCode;
  }
}

export class NotFoundError extends DatabaseError {
  constructor(entity: string, identifier: string) {
    super('NOT_FOUND', `${entity} with identifier "${identifier}" was not found.`);
    this.name = 'NotFoundError';
  }
}

export function getErrorMessage(error: unknown, fallback = 'An unexpected error occurred.'): string {
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }
  if (typeof error === 'string' && error.trim().length > 0) {
    return error;
  }
  return fallback;
}

export function isUniqueConstraintError(error: unknown): boolean {
  const message = getErrorMessage(error, '').toUpperCase();
  return message.includes('UNIQUE CONSTRAINT') || message.includes('PRIMARY KEY');
}
