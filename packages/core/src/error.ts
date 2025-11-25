// Structured error types for Alloy
// Following type-theoretic principles: errors are values, not exceptions

import { type SourceLocation } from './ast.js';

/**
 * Error severity
 */
export type ErrorSeverity = 'error' | 'warning';

/**
 * Error category for classification
 */
export type ErrorCategory = 'parse' | 'type' | 'validation' | 'generation' | 'io' | 'config';

/**
 * Structured error with context
 * Immutable error value
 */
export type AlloyError = {
  readonly category: ErrorCategory;
  readonly severity: ErrorSeverity;
  readonly message: string;
  readonly loc?: SourceLocation;
  readonly hint?: string;
  readonly cause?: Error;
};

/**
 * Constructor for parse errors
 */
export const parseError = (message: string, loc?: SourceLocation, hint?: string): AlloyError => ({
  category: 'parse',
  severity: 'error',
  message,
  loc,
  hint,
});

/**
 * Constructor for type errors
 */
export const typeError = (message: string, loc?: SourceLocation, hint?: string): AlloyError => ({
  category: 'type',
  severity: 'error',
  message,
  loc,
  hint,
});

/**
 * Constructor for validation errors
 */
export const validationError = (
  message: string,
  loc?: SourceLocation,
  hint?: string
): AlloyError => ({
  category: 'validation',
  severity: 'error',
  message,
  loc,
  hint,
});

/**
 * Constructor for validation warnings
 */
export const validationWarning = (
  message: string,
  loc?: SourceLocation,
  hint?: string
): AlloyError => ({
  category: 'validation',
  severity: 'warning',
  message,
  loc,
  hint,
});

/**
 * Constructor for generation errors
 */
export const generationError = (
  message: string,
  loc?: SourceLocation,
  hint?: string
): AlloyError => ({
  category: 'generation',
  severity: 'error',
  message,
  loc,
  hint,
});

/**
 * Constructor for I/O errors
 */
export const ioError = (message: string, cause?: Error, hint?: string): AlloyError => ({
  category: 'io',
  severity: 'error',
  message,
  cause,
  hint,
});

/**
 * Constructor for config errors
 */
export const configError = (message: string, hint?: string): AlloyError => ({
  category: 'config',
  severity: 'error',
  message,
  hint,
});

/**
 * Format source location for display
 */
export const formatLocation = (loc: SourceLocation): string => {
  return `${loc.file}:${loc.line}:${loc.column}`;
};

/**
 * Format error for display
 * Pure function - no side effects
 */
export const formatError = (error: AlloyError): string => {
  const parts: string[] = [];

  // Severity and category
  const prefix = error.severity === 'error' ? 'Error' : 'Warning';
  parts.push(`${prefix} [${error.category}]:`);

  // Location if available
  if (error.loc) {
    parts.push(formatLocation(error.loc));
  }

  // Message
  parts.push(error.message);

  // Hint if available
  if (error.hint) {
    parts.push(`\nHint: ${error.hint}`);
  }

  // Cause if available
  if (error.cause) {
    parts.push(`\nCause: ${error.cause.message}`);
  }

  return parts.join(' ');
};

/**
 * Format multiple errors
 */
export const formatErrors = (errors: readonly AlloyError[]): string => {
  return errors.map(formatError).join('\n\n');
};

/**
 * Check if error is a warning
 */
export const isWarning = (error: AlloyError): boolean => {
  return error.severity === 'warning';
};

/**
 * Filter errors by severity
 */
export const filterBySeverity = (
  errors: readonly AlloyError[],
  severity: ErrorSeverity
): readonly AlloyError[] => {
  return errors.filter((e) => e.severity === severity);
};

/**
 * Filter errors by category
 */
export const filterByCategory = (
  errors: readonly AlloyError[],
  category: ErrorCategory
): readonly AlloyError[] => {
  return errors.filter((e) => e.category === category);
};

/**
 * Count errors (excluding warnings)
 */
export const countErrors = (errors: readonly AlloyError[]): number => {
  return errors.filter((e) => e.severity === 'error').length;
};

/**
 * Count warnings
 */
export const countWarnings = (errors: readonly AlloyError[]): number => {
  return errors.filter((e) => e.severity === 'warning').length;
};
