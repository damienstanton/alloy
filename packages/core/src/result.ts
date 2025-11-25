// Result type - canonical ADT for error handling
// Propositions are types. Proofs are programs.

/**
 * Result type representing success or failure
 * Eliminates exceptions in library code
 */
export type Result<T, E = Error> =
  | { readonly tag: 'ok'; readonly value: T }
  | { readonly tag: 'err'; readonly error: E };

/**
 * Constructor for success case
 * Witness: value of type T proves successful computation
 */
export const ok = <T, E = never>(value: T): Result<T, E> => ({
  tag: 'ok',
  value,
});

/**
 * Constructor for error case
 * Witness: error of type E proves failed computation
 */
export const err = <T = never, E = Error>(error: E): Result<T, E> => ({
  tag: 'err',
  error,
});

/**
 * Pattern matching - proof by cases
 * Every Result must be either ok or err (totality)
 */
export const match = <T, E, R>(
  result: Result<T, E>,
  cases: {
    readonly ok: (value: T) => R;
    readonly err: (error: E) => R;
  }
): R => {
  switch (result.tag) {
    case 'ok':
      return cases.ok(result.value);
    case 'err':
      return cases.err(result.error);
  }
};

/**
 * Functor instance for Result
 * Maps success values, preserves errors
 */
export const map = <T, U, E>(result: Result<T, E>, f: (value: T) => U): Result<U, E> => {
  return match(result, {
    ok: (value) => ok(f(value)),
    err: (error) => err(error),
  });
};

/**
 * Monad instance for Result (flatMap/chain)
 * Sequences computations that may fail
 */
export const flatMap = <T, U, E>(
  result: Result<T, E>,
  f: (value: T) => Result<U, E>
): Result<U, E> => {
  return match(result, {
    ok: (value) => f(value),
    err: (error) => err(error),
  });
};

/**
 * Type guard for ok case
 */
export const isOk = <T, E>(result: Result<T, E>): result is { tag: 'ok'; value: T } => {
  return result.tag === 'ok';
};

/**
 * Type guard for err case
 */
export const isErr = <T, E>(result: Result<T, E>): result is { tag: 'err'; error: E } => {
  return result.tag === 'err';
};

/**
 * Unwrap value or throw error (use sparingly, mainly for tests)
 */
export const unwrap = <T, E>(result: Result<T, E>): T => {
  return match(result, {
    ok: (value) => value,
    err: (error) => {
      throw error;
    },
  });
};

/**
 * Unwrap value or return default
 */
export const unwrapOr = <T, E>(result: Result<T, E>, defaultValue: T): T => {
  return match(result, {
    ok: (value) => value,
    err: () => defaultValue,
  });
};

/**
 * Combine multiple Results into a single Result of array
 * Fails fast on first error
 */
export const all = <T, E>(results: readonly Result<T, E>[]): Result<readonly T[], E> => {
  const values: T[] = [];
  for (const result of results) {
    if (result.tag === 'err') {
      return result;
    }
    values.push(result.value);
  }
  return ok(values);
};
