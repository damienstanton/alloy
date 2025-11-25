// Configuration for Alloy transpiler
// Following type-theoretic principles: configuration is a value, loading is a computation that may fail

import { type Result, ok, err } from './result.js';

/**
 * Target platform for code generation
 */
export type Target = 'swift' | 'compose' | 'all';

/**
 * Log level
 */
export type LogLevel = 'error' | 'warn' | 'info' | 'debug';

/**
 * Custom component mapping
 * Maps TSX component to platform-specific implementation
 */
export type ComponentMapping = {
  readonly tsx: string;
  readonly swift?: string;
  readonly compose?: string;
};

/**
 * Alloy configuration
 * Immutable configuration object
 */
export type Config = {
  readonly target: Target;
  readonly input: string;
  readonly output: string;
  readonly moduleName: string;
  readonly preserveComments: boolean;
  readonly strict: boolean;
  readonly logLevel: LogLevel;
  readonly customMappings: readonly ComponentMapping[];
};

/**
 * Partial configuration (for merging with defaults)
 */
export type PartialConfig = Partial<Config>;

/**
 * Default configuration
 */
export const defaultConfig: Config = {
  target: 'all',
  input: './src',
  output: './dist',
  moduleName: 'Alloy',
  preserveComments: false,
  strict: false,
  logLevel: 'info',
  customMappings: [],
};

/**
 * Validate target platform
 */
const validateTarget = (target: unknown): Result<Target, string> => {
  if (target === 'swift' || target === 'compose' || target === 'all') {
    return ok(target);
  }
  return err(`Invalid target: ${target}. Must be 'swift', 'compose', or 'all'`);
};

/**
 * Validate log level
 */
const validateLogLevel = (level: unknown): Result<LogLevel, string> => {
  if (level === 'error' || level === 'warn' || level === 'info' || level === 'debug') {
    return ok(level);
  }
  return err(`Invalid log level: ${level}. Must be 'error', 'warn', 'info', or 'debug'`);
};

/**
 * Validate module name (must be valid identifier)
 */
const validateModuleName = (name: unknown): Result<string, string> => {
  if (typeof name !== 'string') {
    return err('Module name must be a string');
  }
  if (!/^[A-Z][a-zA-Z0-9]*$/.test(name)) {
    return err(
      `Invalid module name: ${name}. Must start with uppercase letter and contain only alphanumeric characters`
    );
  }
  return ok(name);
};

/**
 * Merge partial config with defaults
 * Provides totality - always produces a valid config
 */
export const mergeConfig = (partial: PartialConfig): Config => {
  return {
    target: partial.target ?? defaultConfig.target,
    input: partial.input ?? defaultConfig.input,
    output: partial.output ?? defaultConfig.output,
    moduleName: partial.moduleName ?? defaultConfig.moduleName,
    preserveComments: partial.preserveComments ?? defaultConfig.preserveComments,
    strict: partial.strict ?? defaultConfig.strict,
    logLevel: partial.logLevel ?? defaultConfig.logLevel,
    customMappings: partial.customMappings ?? defaultConfig.customMappings,
  };
};

/**
 * Validate configuration
 * Returns Result to report validation errors
 */
export const validateConfig = (config: Config): Result<Config, string> => {
  // Validate target
  const targetResult = validateTarget(config.target);
  if (targetResult.tag === 'err') {
    return targetResult;
  }

  // Validate log level
  const logLevelResult = validateLogLevel(config.logLevel);
  if (logLevelResult.tag === 'err') {
    return logLevelResult;
  }

  // Validate module name
  const moduleNameResult = validateModuleName(config.moduleName);
  if (moduleNameResult.tag === 'err') {
    return moduleNameResult;
  }

  // Validate paths are non-empty
  if (config.input.length === 0) {
    return err('Input path cannot be empty');
  }
  if (config.output.length === 0) {
    return err('Output path cannot be empty');
  }

  return ok(config);
};

/**
 * Load and validate configuration
 * Composition of merge and validate
 */
export const loadConfig = (partial: PartialConfig): Result<Config, string> => {
  const merged = mergeConfig(partial);
  return validateConfig(merged);
};
