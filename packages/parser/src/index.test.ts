import { describe, it, expect } from 'vitest';
import { VERSION } from './index.js';

describe('Parser Package', () => {
  it('exports version', () => {
    expect(VERSION).toBe('0.1.0-alpha');
  });

  it('has correct package structure', () => {
    expect(typeof VERSION).toBe('string');
  });
});
