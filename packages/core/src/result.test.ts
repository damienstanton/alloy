import { describe, it, expect } from 'vitest';
import {
  ok,
  err,
  match,
  map,
  flatMap,
  isOk,
  isErr,
  unwrap,
  unwrapOr,
  all,
  type Result,
} from './result.js';

describe('Result<T, E>', () => {
  describe('constructors', () => {
    it('ok creates success result', () => {
      const result = ok(42);
      expect(result).toEqual({ tag: 'ok', value: 42 });
    });

    it('err creates error result', () => {
      const result = err('failure');
      expect(result).toEqual({ tag: 'err', error: 'failure' });
    });
  });

  describe('pattern matching', () => {
    it('matches ok case', () => {
      const result = ok(42);
      const output = match(result, {
        ok: (value) => `success: ${value}`,
        err: (error) => `error: ${error}`,
      });
      expect(output).toBe('success: 42');
    });

    it('matches err case', () => {
      const result = err('failure');
      const output = match(result, {
        ok: (value) => `success: ${value}`,
        err: (error) => `error: ${error}`,
      });
      expect(output).toBe('error: failure');
    });
  });

  describe('functor (map)', () => {
    it('maps ok values', () => {
      const result = ok(5);
      const mapped = map(result, (x) => x * 2);
      expect(mapped).toEqual(ok(10));
    });

    it('preserves err', () => {
      const result = err('failure');
      const mapped = map(result, (x: number) => x * 2);
      expect(mapped).toEqual(err('failure'));
    });
  });

  describe('monad (flatMap)', () => {
    it('chains successful computations', () => {
      const divide = (a: number, b: number): Result<number, string> =>
        b === 0 ? err('division by zero') : ok(a / b);

      const result = flatMap(ok(10), (x) => divide(x, 2));
      expect(result).toEqual(ok(5));
    });

    it('short-circuits on first error', () => {
      const divide = (a: number, b: number): Result<number, string> =>
        b === 0 ? err('division by zero') : ok(a / b);

      const result = flatMap(ok(10), (x) => divide(x, 0));
      expect(result).toEqual(err('division by zero'));
    });

    it('preserves initial error', () => {
      const divide = (a: number, b: number): Result<number, string> =>
        b === 0 ? err('division by zero') : ok(a / b);

      const result = flatMap(err('initial error'), (x: number) => divide(x, 2));
      expect(result).toEqual(err('initial error'));
    });
  });

  describe('type guards', () => {
    it('isOk returns true for ok', () => {
      const result = ok(42);
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value).toBe(42);
      }
    });

    it('isOk returns false for err', () => {
      const result = err('failure');
      expect(isOk(result)).toBe(false);
    });

    it('isErr returns true for err', () => {
      const result = err('failure');
      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error).toBe('failure');
      }
    });

    it('isErr returns false for ok', () => {
      const result = ok(42);
      expect(isErr(result)).toBe(false);
    });
  });

  describe('unwrap operations', () => {
    it('unwrap extracts ok value', () => {
      const result = ok(42);
      expect(unwrap(result)).toBe(42);
    });

    it('unwrap throws on err', () => {
      const result = err(new Error('failure'));
      expect(() => unwrap(result)).toThrow('failure');
    });

    it('unwrapOr returns value for ok', () => {
      const result = ok(42);
      expect(unwrapOr(result, 0)).toBe(42);
    });

    it('unwrapOr returns default for err', () => {
      const result = err('failure');
      expect(unwrapOr(result, 0)).toBe(0);
    });
  });

  describe('all combinator', () => {
    it('combines all ok results', () => {
      const results = [ok(1), ok(2), ok(3)];
      const combined = all(results);
      expect(combined).toEqual(ok([1, 2, 3]));
    });

    it('fails fast on first error', () => {
      const results = [ok(1), err('failure'), ok(3)];
      const combined = all(results);
      expect(combined).toEqual(err('failure'));
    });

    it('returns ok empty array for empty input', () => {
      const results: Result<number, string>[] = [];
      const combined = all(results);
      expect(combined).toEqual(ok([]));
    });
  });

  describe('real-world example: validation', () => {
    type User = { name: string; age: number };

    const validateName = (name: string): Result<string, string> =>
      name.length > 0 ? ok(name) : err('Name cannot be empty');

    const validateAge = (age: number): Result<number, string> =>
      age >= 0 && age < 150 ? ok(age) : err('Age must be between 0 and 150');

    const createUser = (name: string, age: number): Result<User, string> => {
      const nameResult = validateName(name);
      const ageResult = validateAge(age);

      return flatMap(nameResult, (validName) =>
        flatMap(ageResult, (validAge) => ok({ name: validName, age: validAge }))
      );
    };

    it('creates valid user', () => {
      const result = createUser('Alice', 30);
      expect(result).toEqual(ok({ name: 'Alice', age: 30 }));
    });

    it('fails on invalid name', () => {
      const result = createUser('', 30);
      expect(result).toEqual(err('Name cannot be empty'));
    });

    it('fails on invalid age', () => {
      const result = createUser('Alice', 200);
      expect(result).toEqual(err('Age must be between 0 and 150'));
    });
  });
});
