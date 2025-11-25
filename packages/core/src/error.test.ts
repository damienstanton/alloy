import { describe, it, expect } from 'vitest';
import {
  parseError,
  typeError,
  validationError,
  validationWarning,
  generationError,
  ioError,
  configError,
  formatError,
  formatErrors,
  formatLocation,
  isWarning,
  filterBySeverity,
  filterByCategory,
  countErrors,
  countWarnings,
} from './error.js';
import { type SourceLocation } from './ast.js';

describe('Error', () => {
  const testLoc: SourceLocation = {
    file: 'test.tsx',
    line: 10,
    column: 5,
  };

  describe('error constructors', () => {
    it('creates parse error', () => {
      const error = parseError('Unexpected token', testLoc, 'Check syntax');
      expect(error.category).toBe('parse');
      expect(error.severity).toBe('error');
      expect(error.message).toBe('Unexpected token');
      expect(error.loc).toEqual(testLoc);
      expect(error.hint).toBe('Check syntax');
    });

    it('creates type error', () => {
      const error = typeError('Type mismatch', testLoc);
      expect(error.category).toBe('type');
      expect(error.severity).toBe('error');
      expect(error.message).toBe('Type mismatch');
    });

    it('creates validation error', () => {
      const error = validationError('Invalid prop');
      expect(error.category).toBe('validation');
      expect(error.severity).toBe('error');
    });

    it('creates validation warning', () => {
      const warning = validationWarning('Deprecated feature');
      expect(warning.category).toBe('validation');
      expect(warning.severity).toBe('warning');
    });

    it('creates generation error', () => {
      const error = generationError('Cannot generate code');
      expect(error.category).toBe('generation');
      expect(error.severity).toBe('error');
    });

    it('creates I/O error with cause', () => {
      const cause = new Error('File not found');
      const error = ioError('Cannot read file', cause);
      expect(error.category).toBe('io');
      expect(error.severity).toBe('error');
      expect(error.cause).toBe(cause);
    });

    it('creates config error', () => {
      const error = configError('Invalid configuration');
      expect(error.category).toBe('config');
      expect(error.severity).toBe('error');
    });
  });

  describe('formatLocation', () => {
    it('formats location as file:line:column', () => {
      const formatted = formatLocation(testLoc);
      expect(formatted).toBe('test.tsx:10:5');
    });
  });

  describe('formatError', () => {
    it('formats error with all fields', () => {
      const error = parseError('Unexpected token', testLoc, 'Check syntax');
      const formatted = formatError(error);
      expect(formatted).toContain('Error [parse]:');
      expect(formatted).toContain('test.tsx:10:5');
      expect(formatted).toContain('Unexpected token');
      expect(formatted).toContain('Hint: Check syntax');
    });

    it('formats error without optional fields', () => {
      const error = configError('Invalid config');
      const formatted = formatError(error);
      expect(formatted).toContain('Error [config]:');
      expect(formatted).toContain('Invalid config');
      expect(formatted).not.toContain('Hint:');
    });

    it('formats warning', () => {
      const warning = validationWarning('Deprecated');
      const formatted = formatError(warning);
      expect(formatted).toContain('Warning [validation]:');
    });

    it('includes cause if present', () => {
      const cause = new Error('Original error');
      const error = ioError('File error', cause);
      const formatted = formatError(error);
      expect(formatted).toContain('Cause: Original error');
    });
  });

  describe('formatErrors', () => {
    it('formats multiple errors separated by newlines', () => {
      const errors = [parseError('Error 1'), typeError('Error 2')];
      const formatted = formatErrors(errors);
      expect(formatted).toContain('Error [parse]: Error 1');
      expect(formatted).toContain('Error [type]: Error 2');
      expect(formatted.split('\n\n')).toHaveLength(2);
    });
  });

  describe('isWarning', () => {
    it('returns true for warnings', () => {
      const warning = validationWarning('Warning');
      expect(isWarning(warning)).toBe(true);
    });

    it('returns false for errors', () => {
      const error = parseError('Error');
      expect(isWarning(error)).toBe(false);
    });
  });

  describe('filterBySeverity', () => {
    const errors = [
      parseError('Error 1'),
      validationWarning('Warning 1'),
      typeError('Error 2'),
      validationWarning('Warning 2'),
    ];

    it('filters errors', () => {
      const filtered = filterBySeverity(errors, 'error');
      expect(filtered).toHaveLength(2);
      expect(filtered[0]?.message).toBe('Error 1');
      expect(filtered[1]?.message).toBe('Error 2');
    });

    it('filters warnings', () => {
      const filtered = filterBySeverity(errors, 'warning');
      expect(filtered).toHaveLength(2);
      expect(filtered[0]?.message).toBe('Warning 1');
      expect(filtered[1]?.message).toBe('Warning 2');
    });
  });

  describe('filterByCategory', () => {
    const errors = [
      parseError('Parse error'),
      typeError('Type error'),
      parseError('Another parse error'),
    ];

    it('filters by category', () => {
      const filtered = filterByCategory(errors, 'parse');
      expect(filtered).toHaveLength(2);
      expect(filtered.every((e) => e.category === 'parse')).toBe(true);
    });
  });

  describe('count functions', () => {
    const allErrors = [
      parseError('Error 1'),
      validationWarning('Warning 1'),
      typeError('Error 2'),
      validationWarning('Warning 2'),
    ];

    it('counts errors', () => {
      expect(countErrors(allErrors)).toBe(2);
    });

    it('counts warnings', () => {
      expect(countWarnings(allErrors)).toBe(2);
    });
  });
});
