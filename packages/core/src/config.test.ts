import { describe, it, expect } from 'vitest';
import {
  defaultConfig,
  mergeConfig,
  validateConfig,
  loadConfig,
  type Config,
  type PartialConfig,
} from './config.js';
import { isOk, isErr } from './result.js';

describe('Config', () => {
  describe('defaultConfig', () => {
    it('provides sensible defaults', () => {
      expect(defaultConfig.target).toBe('all');
      expect(defaultConfig.input).toBe('./src');
      expect(defaultConfig.output).toBe('./dist');
      expect(defaultConfig.moduleName).toBe('Alloy');
      expect(defaultConfig.preserveComments).toBe(false);
      expect(defaultConfig.strict).toBe(false);
      expect(defaultConfig.logLevel).toBe('info');
      expect(defaultConfig.customMappings).toEqual([]);
    });
  });

  describe('mergeConfig', () => {
    it('uses defaults for missing fields', () => {
      const partial: PartialConfig = { target: 'swift' };
      const merged = mergeConfig(partial);
      expect(merged.target).toBe('swift');
      expect(merged.input).toBe(defaultConfig.input);
      expect(merged.output).toBe(defaultConfig.output);
    });

    it('overrides defaults with provided values', () => {
      const partial: PartialConfig = {
        target: 'compose',
        moduleName: 'MyApp',
        strict: true,
      };
      const merged = mergeConfig(partial);
      expect(merged.target).toBe('compose');
      expect(merged.moduleName).toBe('MyApp');
      expect(merged.strict).toBe(true);
    });

    it('handles empty partial config', () => {
      const merged = mergeConfig({});
      expect(merged).toEqual(defaultConfig);
    });
  });

  describe('validateConfig', () => {
    it('accepts valid configuration', () => {
      const config: Config = {
        ...defaultConfig,
        moduleName: 'ValidName',
      };
      const result = validateConfig(config);
      expect(isOk(result)).toBe(true);
    });

    it('rejects invalid target', () => {
      const config = {
        ...defaultConfig,
        target: 'invalid' as any,
      };
      const result = validateConfig(config);
      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error).toContain('Invalid target');
      }
    });

    it('rejects invalid log level', () => {
      const config = {
        ...defaultConfig,
        logLevel: 'trace' as any,
      };
      const result = validateConfig(config);
      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error).toContain('Invalid log level');
      }
    });

    it('rejects invalid module name - lowercase start', () => {
      const config = {
        ...defaultConfig,
        moduleName: 'invalidName',
      };
      const result = validateConfig(config);
      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error).toContain('Invalid module name');
      }
    });

    it('rejects invalid module name - special characters', () => {
      const config = {
        ...defaultConfig,
        moduleName: 'Invalid-Name',
      };
      const result = validateConfig(config);
      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error).toContain('Invalid module name');
      }
    });

    it('rejects empty input path', () => {
      const config = {
        ...defaultConfig,
        input: '',
      };
      const result = validateConfig(config);
      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error).toContain('Input path cannot be empty');
      }
    });

    it('rejects empty output path', () => {
      const config = {
        ...defaultConfig,
        output: '',
      };
      const result = validateConfig(config);
      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error).toContain('Output path cannot be empty');
      }
    });
  });

  describe('loadConfig', () => {
    it('loads and validates valid partial config', () => {
      const partial: PartialConfig = {
        target: 'swift',
        moduleName: 'MyModule',
      };
      const result = loadConfig(partial);
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.target).toBe('swift');
        expect(result.value.moduleName).toBe('MyModule');
      }
    });

    it('fails validation for invalid partial config', () => {
      const partial: PartialConfig = {
        moduleName: 'invalid-name',
      };
      const result = loadConfig(partial);
      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error).toContain('Invalid module name');
      }
    });

    it('loads empty config with defaults', () => {
      const result = loadConfig({});
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value).toEqual(defaultConfig);
      }
    });
  });
});
