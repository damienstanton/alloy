// Logger utility following functional principles
// Pure functions for log formatting, impure I/O at boundaries

import { type LogLevel } from './config.js';

/**
 * Log entry
 * Immutable record of a log message
 */
export type LogEntry = {
  readonly level: LogLevel;
  readonly message: string;
  readonly timestamp: Date;
  readonly context?: Record<string, unknown>;
};

/**
 * Logger interface
 * Side-effecting operations pushed to boundary
 */
export type Logger = {
  readonly error: (message: string, context?: Record<string, unknown>) => void;
  readonly warn: (message: string, context?: Record<string, unknown>) => void;
  readonly info: (message: string, context?: Record<string, unknown>) => void;
  readonly debug: (message: string, context?: Record<string, unknown>) => void;
};

/**
 * Log level priority for filtering
 */
const logLevelPriority: Record<LogLevel, number> = {
  error: 0,
  warn: 1,
  info: 2,
  debug: 3,
};

/**
 * Check if message should be logged based on configured level
 */
export const shouldLog = (messageLevel: LogLevel, configuredLevel: LogLevel): boolean => {
  return logLevelPriority[messageLevel] <= logLevelPriority[configuredLevel];
};

/**
 * Format log entry to string
 * Pure function - no side effects
 */
export const formatLogEntry = (entry: LogEntry): string => {
  const timestamp = entry.timestamp.toISOString();
  const level = entry.level.toUpperCase().padEnd(5);
  const context = entry.context ? ` ${JSON.stringify(entry.context)}` : '';
  return `[${timestamp}] ${level} ${entry.message}${context}`;
};

/**
 * ANSI color codes for terminal output
 */
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  gray: '\x1b[90m',
} as const;

/**
 * Format log entry with colors
 * Pure function - returns colored string
 */
export const formatLogEntryWithColor = (entry: LogEntry): string => {
  const timestamp = entry.timestamp.toISOString();
  const levelColors: Record<LogLevel, string> = {
    error: colors.red,
    warn: colors.yellow,
    info: colors.blue,
    debug: colors.gray,
  };
  const color = levelColors[entry.level];
  const level = entry.level.toUpperCase().padEnd(5);
  const context = entry.context ? ` ${JSON.stringify(entry.context)}` : '';
  return `${colors.gray}[${timestamp}]${colors.reset} ${color}${level}${colors.reset} ${entry.message}${context}`;
};

/**
 * Create log entry
 * Pure function - constructs immutable log entry
 */
export const createLogEntry = (
  level: LogLevel,
  message: string,
  context?: Record<string, unknown>
): LogEntry => ({
  level,
  message,
  timestamp: new Date(),
  context,
});

/**
 * Create logger with configured level and output function
 * Higher-order function returning logger interface
 */
export const createLogger = (
  configuredLevel: LogLevel,
  output: (formatted: string) => void = console.log,
  useColor = true
): Logger => {
  const log = (level: LogLevel, message: string, context?: Record<string, unknown>): void => {
    if (!shouldLog(level, configuredLevel)) {
      return;
    }
    const entry = createLogEntry(level, message, context);
    const formatted = useColor ? formatLogEntryWithColor(entry) : formatLogEntry(entry);
    output(formatted);
  };

  return {
    error: (message, context) => log('error', message, context),
    warn: (message, context) => log('warn', message, context),
    info: (message, context) => log('info', message, context),
    debug: (message, context) => log('debug', message, context),
  };
};

/**
 * No-op logger for testing or when logging is disabled
 */
export const nullLogger: Logger = {
  error: () => {},
  warn: () => {},
  info: () => {},
  debug: () => {},
};
