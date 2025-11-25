import { describe, it, expect } from 'vitest';
import { version } from './index.js';

describe('Compose Generator Package', () => {
  it('exports version', () => {
    expect(version).toBe('0.1.0-alpha');
  });

  it('has correct package structure', () => {
    expect(typeof version).toBe('string');
  });
});
