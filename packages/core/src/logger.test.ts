import { describe, it, expect } from 'vitest';
import {
  shouldLog,
  formatLogEntry,
  formatLogEntryWithColor,
  createLogEntry,
  createLogger,
  nullLogger,
} from './logger.js';

describe('Logger', () => {
  describe('shouldLog', () => {
    it('logs error when level is error', () => {
      expect(shouldLog('error', 'error')).toBe(true);
    });

    it('does not log debug when level is error', () => {
      expect(shouldLog('debug', 'error')).toBe(false);
    });

    it('logs error when level is debug', () => {
      expect(shouldLog('error', 'debug')).toBe(true);
    });

    it('logs info when level is info', () => {
      expect(shouldLog('info', 'info')).toBe(true);
    });

    it('does not log debug when level is info', () => {
      expect(shouldLog('debug', 'info')).toBe(false);
    });
  });

  describe('formatLogEntry', () => {
    it('formats entry without context', () => {
      const entry = createLogEntry('info', 'Test message');
      const formatted = formatLogEntry(entry);
      expect(formatted).toContain('INFO');
      expect(formatted).toContain('Test message');
    });

    it('formats entry with context', () => {
      const entry = createLogEntry('error', 'Error occurred', { code: 500 });
      const formatted = formatLogEntry(entry);
      expect(formatted).toContain('ERROR');
      expect(formatted).toContain('Error occurred');
      expect(formatted).toContain('"code":500');
    });
  });

  describe('formatLogEntryWithColor', () => {
    it('formats entry with ANSI color codes', () => {
      const entry = createLogEntry('error', 'Error message');
      const formatted = formatLogEntryWithColor(entry);
      expect(formatted).toContain('ERROR');
      expect(formatted).toContain('Error message');
      // Should contain ANSI escape codes
      expect(formatted).toMatch(/\u001b\[\d+m/);
    });

    it('formats entry with context and colors', () => {
      const entry = createLogEntry('warn', 'Warning', { key: 'value' });
      const formatted = formatLogEntryWithColor(entry);
      expect(formatted).toContain('WARN');
      expect(formatted).toContain('Warning');
      expect(formatted).toContain('"key":"value"');
    });

    it('uses different colors for different levels', () => {
      const error = formatLogEntryWithColor(createLogEntry('error', 'Error'));
      const warn = formatLogEntryWithColor(createLogEntry('warn', 'Warn'));
      const info = formatLogEntryWithColor(createLogEntry('info', 'Info'));
      const debug = formatLogEntryWithColor(createLogEntry('debug', 'Debug'));

      // Each should contain different color codes (red, yellow, blue, gray)
      expect(error).not.toBe(warn);
      expect(warn).not.toBe(info);
      expect(info).not.toBe(debug);
    });
  });

  describe('createLogger', () => {
    it('creates logger with configured level', () => {
      const messages: string[] = [];
      const logger = createLogger('info', (msg) => messages.push(msg), false);

      logger.error('Error message');
      logger.info('Info message');
      logger.debug('Debug message');

      expect(messages).toHaveLength(2);
      expect(messages[0]).toContain('ERROR');
      expect(messages[0]).toContain('Error message');
      expect(messages[1]).toContain('INFO');
      expect(messages[1]).toContain('Info message');
    });

    it('logs with context', () => {
      const messages: string[] = [];
      const logger = createLogger('debug', (msg) => messages.push(msg), false);

      logger.error('Error', { file: 'test.ts' });

      expect(messages[0]).toContain('Error');
      expect(messages[0]).toContain('"file":"test.ts"');
    });

    it('respects log level filtering', () => {
      const messages: string[] = [];
      const logger = createLogger('warn', (msg) => messages.push(msg), false);

      logger.error('Error');
      logger.warn('Warning');
      logger.info('Info');
      logger.debug('Debug');

      expect(messages).toHaveLength(2);
      expect(messages[0]).toContain('ERROR');
      expect(messages[1]).toContain('WARN');
    });
  });

  describe('nullLogger', () => {
    it('does not output anything', () => {
      // Should not throw
      nullLogger.error('Error');
      nullLogger.warn('Warning');
      nullLogger.info('Info');
      nullLogger.debug('Debug');
    });
  });
});
