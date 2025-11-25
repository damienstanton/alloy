// Core package exports
// Public API for @alloy/core

// Result type for error handling
export {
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

// AST types for intermediate representation
export type {
  ASTNode,
  SourceLocation,
  TSType,
  Property,
  PropDefinition,
  JSXAttribute,
  Component,
  JSXElement,
  JSXChild,
  Expression,
  Module,
  ImportDeclaration,
  ImportSpecifier,
  HookCall,
  ComponentBody,
} from './ast.js';

// Configuration types and utilities
export {
  loadConfig,
  validateConfig,
  mergeConfig,
  type Config,
  type PartialConfig,
  type Target,
  type LogLevel,
  type ComponentMapping,
} from './config.js';

// Logger utilities
export {
  createLogger,
  nullLogger,
  shouldLog,
  formatLogEntry,
  formatLogEntryWithColor,
  type Logger,
  type LogEntry,
} from './logger.js';

// Error handling types and utilities
export {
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
  type AlloyError,
  type ErrorSeverity,
  type ErrorCategory,
} from './error.js';
