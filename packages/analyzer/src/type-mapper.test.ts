// Tests for type mapping

import { describe, it, expect } from 'vitest';
import {
  mapPrimitive,
  mapArray,
  mapOptional,
  mapFunction,
  mapObject,
  mapUnion,
  mapType,
  mapTypes,
  type Platform,
} from './type-mapper.js';
import type { TSType } from '@alloy/core';

describe('mapPrimitive', () => {
  describe('Swift', () => {
    const platform: Platform = 'swift';

    it('maps string to String', () => {
      expect(mapPrimitive('string', platform)).toBe('String');
    });

    it('maps number to Double', () => {
      expect(mapPrimitive('number', platform)).toBe('Double');
    });

    it('maps boolean to Bool', () => {
      expect(mapPrimitive('boolean', platform)).toBe('Bool');
    });

    it('maps void to Void', () => {
      expect(mapPrimitive('void', platform)).toBe('Void');
    });

    it('maps null to Void', () => {
      expect(mapPrimitive('null', platform)).toBe('Void');
    });

    it('maps undefined to Void', () => {
      expect(mapPrimitive('undefined', platform)).toBe('Void');
    });
  });

  describe('Kotlin', () => {
    const platform: Platform = 'kotlin';

    it('maps string to String', () => {
      expect(mapPrimitive('string', platform)).toBe('String');
    });

    it('maps number to Double', () => {
      expect(mapPrimitive('number', platform)).toBe('Double');
    });

    it('maps boolean to Boolean', () => {
      expect(mapPrimitive('boolean', platform)).toBe('Boolean');
    });

    it('maps void to Unit', () => {
      expect(mapPrimitive('void', platform)).toBe('Unit');
    });

    it('maps null to Unit', () => {
      expect(mapPrimitive('null', platform)).toBe('Unit');
    });

    it('maps undefined to Unit', () => {
      expect(mapPrimitive('undefined', platform)).toBe('Unit');
    });
  });
});

describe('mapArray', () => {
  it('maps array to Swift array syntax', () => {
    expect(mapArray('String', 'swift')).toBe('[String]');
    expect(mapArray('Int', 'swift')).toBe('[Int]');
  });

  it('maps array to Kotlin List syntax', () => {
    expect(mapArray('String', 'kotlin')).toBe('List<String>');
    expect(mapArray('Int', 'kotlin')).toBe('List<Int>');
  });

  it('handles nested arrays', () => {
    expect(mapArray('[String]', 'swift')).toBe('[[String]]');
    expect(mapArray('List<String>', 'kotlin')).toBe('List<List<String>>');
  });
});

describe('mapOptional', () => {
  it('maps optional to Swift optional syntax', () => {
    expect(mapOptional('String', 'swift')).toBe('String?');
    expect(mapOptional('Int', 'swift')).toBe('Int?');
  });

  it('maps optional to Kotlin nullable syntax', () => {
    expect(mapOptional('String', 'kotlin')).toBe('String?');
    expect(mapOptional('Int', 'kotlin')).toBe('Int?');
  });
});

describe('mapFunction', () => {
  it('maps function with no parameters', () => {
    expect(mapFunction([], 'Void', 'swift')).toBe('() -> Void');
    expect(mapFunction([], 'Unit', 'kotlin')).toBe('() -> Unit');
  });

  it('maps function with one parameter', () => {
    expect(mapFunction(['String'], 'Void', 'swift')).toBe('(String) -> Void');
    expect(mapFunction(['String'], 'Unit', 'kotlin')).toBe('(String) -> Unit');
  });

  it('maps function with multiple parameters', () => {
    expect(mapFunction(['String', 'Int'], 'Bool', 'swift')).toBe('(String, Int) -> Bool');
    expect(mapFunction(['String', 'Int'], 'Boolean', 'kotlin')).toBe('(String, Int) -> Boolean');
  });

  it('maps function returning non-void', () => {
    expect(mapFunction(['String'], 'Int', 'swift')).toBe('(String) -> Int');
    expect(mapFunction(['String'], 'Int', 'kotlin')).toBe('(String) -> Int');
  });
});

describe('mapObject', () => {
  it('maps object type name for Swift', () => {
    expect(mapObject('ButtonProps', 'swift')).toBe('ButtonProps');
  });

  it('maps object type name for Kotlin', () => {
    expect(mapObject('ButtonProps', 'kotlin')).toBe('ButtonProps');
  });
});

describe('mapUnion', () => {
  it('maps union to first type (Phase 1 fallback)', () => {
    const result = mapUnion(['String', 'Int'], 'swift');
    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      expect(result.value).toBe('String');
    }
  });

  it('returns error for empty union', () => {
    const result = mapUnion([], 'swift');
    expect(result.tag).toBe('err');
  });
});

describe('mapType', () => {
  describe('primitives', () => {
    it('maps string type to Swift', () => {
      const type: TSType = { kind: 'primitive', name: 'string' };
      const result = mapType(type, 'swift');

      expect(result.tag).toBe('ok');
      if (result.tag === 'ok') {
        expect(result.value.typeString).toBe('String');
        expect(result.value.platform).toBe('swift');
        expect(result.value.isOptional).toBe(false);
      }
    });

    it('maps boolean type to Kotlin', () => {
      const type: TSType = { kind: 'primitive', name: 'boolean' };
      const result = mapType(type, 'kotlin');

      expect(result.tag).toBe('ok');
      if (result.tag === 'ok') {
        expect(result.value.typeString).toBe('Boolean');
        expect(result.value.platform).toBe('kotlin');
      }
    });
  });

  describe('arrays', () => {
    it('maps string array to Swift', () => {
      const type: TSType = {
        kind: 'array',
        elementType: { kind: 'primitive', name: 'string' },
      };
      const result = mapType(type, 'swift');

      expect(result.tag).toBe('ok');
      if (result.tag === 'ok') {
        expect(result.value.typeString).toBe('[String]');
      }
    });

    it('maps number array to Kotlin', () => {
      const type: TSType = {
        kind: 'array',
        elementType: { kind: 'primitive', name: 'number' },
      };
      const result = mapType(type, 'kotlin');

      expect(result.tag === 'ok');
      if (result.tag === 'ok') {
        expect(result.value.typeString).toBe('List<Double>');
      }
    });

    it('maps nested arrays', () => {
      const type: TSType = {
        kind: 'array',
        elementType: {
          kind: 'array',
          elementType: { kind: 'primitive', name: 'string' },
        },
      };
      const result = mapType(type, 'swift');

      expect(result.tag).toBe('ok');
      if (result.tag === 'ok') {
        expect(result.value.typeString).toBe('[[String]]');
      }
    });
  });

  describe('optionals', () => {
    it('maps optional string to Swift', () => {
      const type: TSType = {
        kind: 'optional',
        baseType: { kind: 'primitive', name: 'string' },
      };
      const result = mapType(type, 'swift');

      expect(result.tag).toBe('ok');
      if (result.tag === 'ok') {
        expect(result.value.typeString).toBe('String?');
        expect(result.value.isOptional).toBe(true);
      }
    });

    it('maps optional array to Kotlin', () => {
      const type: TSType = {
        kind: 'optional',
        baseType: {
          kind: 'array',
          elementType: { kind: 'primitive', name: 'number' },
        },
      };
      const result = mapType(type, 'kotlin');

      expect(result.tag).toBe('ok');
      if (result.tag === 'ok') {
        expect(result.value.typeString).toBe('List<Double>?');
      }
    });

    it('maps optional function to Swift with correct parentheses', () => {
      const type: TSType = {
        kind: 'optional',
        baseType: {
          kind: 'function',
          params: [{ kind: 'primitive', name: 'string' }],
          returnType: { kind: 'primitive', name: 'void' },
        },
      };
      const result = mapType(type, 'swift');

      expect(result.tag).toBe('ok');
      if (result.tag === 'ok') {
        // Should be ((String) -> Void)? not (String) -> Void?
        expect(result.value.typeString).toBe('((String) -> Void)?');
        expect(result.value.isOptional).toBe(true);
      }
    });

    it('maps optional function to Kotlin with correct parentheses', () => {
      const type: TSType = {
        kind: 'optional',
        baseType: {
          kind: 'function',
          params: [
            { kind: 'primitive', name: 'number' },
            { kind: 'primitive', name: 'string' },
          ],
          returnType: { kind: 'primitive', name: 'boolean' },
        },
      };
      const result = mapType(type, 'kotlin');

      expect(result.tag).toBe('ok');
      if (result.tag === 'ok') {
        // Should be ((Double, String) -> Boolean)? not (Double, String) -> Boolean?
        expect(result.value.typeString).toBe('((Double, String) -> Boolean)?');
        expect(result.value.isOptional).toBe(true);
      }
    });
  });

  describe('functions', () => {
    it('maps callback function to Swift', () => {
      const type: TSType = {
        kind: 'function',
        params: [{ kind: 'primitive', name: 'string' }],
        returnType: { kind: 'primitive', name: 'void' },
      };
      const result = mapType(type, 'swift');

      expect(result.tag).toBe('ok');
      if (result.tag === 'ok') {
        expect(result.value.typeString).toBe('(String) -> Void');
      }
    });

    it('maps function with multiple params to Kotlin', () => {
      const type: TSType = {
        kind: 'function',
        params: [
          { kind: 'primitive', name: 'string' },
          { kind: 'primitive', name: 'number' },
        ],
        returnType: { kind: 'primitive', name: 'boolean' },
      };
      const result = mapType(type, 'kotlin');

      expect(result.tag).toBe('ok');
      if (result.tag === 'ok') {
        expect(result.value.typeString).toBe('(String, Double) -> Boolean');
      }
    });
  });

  describe('references', () => {
    it('maps type reference', () => {
      const type: TSType = {
        kind: 'reference',
        name: 'ButtonProps',
      };
      const result = mapType(type, 'swift');

      expect(result.tag).toBe('ok');
      if (result.tag === 'ok') {
        expect(result.value.typeString).toBe('ButtonProps');
      }
    });
  });

  describe('unions', () => {
    it('maps union type (Phase 1 fallback)', () => {
      const type: TSType = {
        kind: 'union',
        types: [
          { kind: 'primitive', name: 'string' },
          { kind: 'primitive', name: 'number' },
        ],
      };
      const result = mapType(type, 'swift');

      expect(result.tag).toBe('ok');
      if (result.tag === 'ok') {
        // Should use first type as fallback
        expect(result.value.typeString).toBe('String');
      }
    });
  });

  describe('literals', () => {
    it('maps string literal to String', () => {
      const type: TSType = {
        kind: 'literal',
        value: 'hello',
      };
      const result = mapType(type, 'swift');

      expect(result.tag).toBe('ok');
      if (result.tag === 'ok') {
        expect(result.value.typeString).toBe('String');
      }
    });

    it('maps number literal to Double', () => {
      const type: TSType = {
        kind: 'literal',
        value: 42,
      };
      const result = mapType(type, 'kotlin');

      expect(result.tag).toBe('ok');
      if (result.tag === 'ok') {
        expect(result.value.typeString).toBe('Double');
      }
    });

    it('maps boolean literal to Bool', () => {
      const type: TSType = {
        kind: 'literal',
        value: true,
      };
      const result = mapType(type, 'swift');

      expect(result.tag).toBe('ok');
      if (result.tag === 'ok') {
        expect(result.value.typeString).toBe('Bool');
      }
    });
  });
});

describe('mapTypes', () => {
  it('maps multiple types', () => {
    const types: TSType[] = [
      { kind: 'primitive', name: 'string' },
      { kind: 'primitive', name: 'number' },
      { kind: 'primitive', name: 'boolean' },
    ];
    const result = mapTypes(types, 'swift');

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      expect(result.value).toHaveLength(3);
      expect(result.value[0]!.typeString).toBe('String');
      expect(result.value[1]!.typeString).toBe('Double');
      expect(result.value[2]!.typeString).toBe('Bool');
    }
  });

  it('returns error if any type fails to map', () => {
    const types: TSType[] = [
      { kind: 'primitive', name: 'string' },
      { kind: 'union', types: [] }, // Invalid union
    ];
    const result = mapTypes(types, 'swift');

    expect(result.tag).toBe('err');
  });
});

describe('Complex type mapping scenarios', () => {
  it('maps optional array of functions', () => {
    const type: TSType = {
      kind: 'optional',
      baseType: {
        kind: 'array',
        elementType: {
          kind: 'function',
          params: [{ kind: 'primitive', name: 'string' }],
          returnType: { kind: 'primitive', name: 'void' },
        },
      },
    };
    const result = mapType(type, 'swift');

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      expect(result.value.typeString).toBe('[(String) -> Void]?');
    }
  });

  it('maps array of optional strings', () => {
    const type: TSType = {
      kind: 'array',
      elementType: {
        kind: 'optional',
        baseType: { kind: 'primitive', name: 'string' },
      },
    };
    const result = mapType(type, 'kotlin');

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      expect(result.value.typeString).toBe('List<String?>');
    }
  });

  it('maps function returning optional array', () => {
    const type: TSType = {
      kind: 'function',
      params: [],
      returnType: {
        kind: 'optional',
        baseType: {
          kind: 'array',
          elementType: { kind: 'primitive', name: 'number' },
        },
      },
    };
    const result = mapType(type, 'swift');

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      expect(result.value.typeString).toBe('() -> [Double]?');
    }
  });
});
