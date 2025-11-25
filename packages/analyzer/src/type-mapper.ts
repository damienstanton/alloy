// Type mapping utilities
// Maps TypeScript types to Swift and Kotlin equivalents

import type { TSType, Result } from '@alloy/core';
import { ok, err } from '@alloy/core';

/**
 * Target platform for type mapping
 */
export type Platform = 'swift' | 'kotlin';

/**
 * Mapped type representation
 */
export type MappedType = {
  readonly platform: Platform;
  readonly typeString: string;
  readonly isOptional: boolean;
};

/**
 * Map primitive TypeScript type to platform-specific type
 */
export const mapPrimitive = (
  name: 'string' | 'number' | 'boolean' | 'void' | 'null' | 'undefined' | 'unknown' | 'any',
  platform: Platform
): string => {
  if (platform === 'swift') {
    switch (name) {
      case 'string':
        return 'String';
      case 'number':
        return 'Double'; // Default to Double, can be refined later
      case 'boolean':
        return 'Bool';
      case 'void':
        return 'Void';
      case 'null':
      case 'undefined':
        return 'Void'; // Swift represents absence as Optional<T>
      case 'unknown':
      case 'any':
        return 'Any'; // Swift's Any type for dynamic types
    }
  } else {
    // kotlin
    switch (name) {
      case 'string':
        return 'String';
      case 'number':
        return 'Double'; // Default to Double, can be refined later
      case 'boolean':
        return 'Boolean';
      case 'void':
        return 'Unit';
      case 'null':
      case 'undefined':
        return 'Unit'; // Kotlin represents absence as T?
      case 'unknown':
      case 'any':
        return 'Any'; // Kotlin's Any type for dynamic types
    }
  }
};

/**
 * Map array type to platform-specific type
 */
export const mapArray = (elementType: string, platform: Platform): string => {
  if (platform === 'swift') {
    return `[${elementType}]`;
  } else {
    return `List<${elementType}>`;
  }
};

/**
 * Map optional type to platform-specific type
 * Both Swift and Kotlin use T? syntax
 */
export const mapOptional = (baseType: string, _platform: Platform): string => {
  // Both Swift and Kotlin use T? syntax
  return `${baseType}?`;
};

/**
 * Map function type to platform-specific type
 * Both Swift and Kotlin use (params) -> returnType syntax
 */
export const mapFunction = (
  params: readonly string[],
  returnType: string,
  _platform: Platform
): string => {
  const paramList = params.length === 0 ? '' : params.join(', ');
  return `(${paramList}) -> ${returnType}`;
};

/**
 * Map object type to platform-specific representation
 * For Phase 1, we generate a simple struct/data class name
 */
export const mapObject = (typeName: string, _platform: Platform): string => {
  // Object types are represented by their interface/type alias name
  // The actual struct/data class generation happens in the generator phase
  return typeName;
};

/**
 * Map union type to platform-specific representation
 * Phase 1: Use first type as fallback (proper sealed classes in later phases)
 */
export const mapUnion = (types: readonly string[], _platform: Platform): Result<string, string> => {
  if (types.length === 0) {
    return err('Union type must have at least one type');
  }

  // For now, use the first type as a best-effort mapping
  // TODO Phase 2: Generate sealed classes for Kotlin, enums for Swift
  return ok(types[0]!);
};

/**
 * Recursively map TypeScript type to platform-specific type
 */
export const mapType = (type: TSType, platform: Platform): Result<MappedType, string> => {
  switch (type.kind) {
    case 'primitive': {
      const typeString = mapPrimitive(type.name, platform);
      return ok({
        platform,
        typeString,
        isOptional: type.name === 'null' || type.name === 'undefined',
      });
    }

    case 'array': {
      const elementResult = mapType(type.elementType, platform);
      if (elementResult.tag === 'err') return elementResult;

      const typeString = mapArray(elementResult.value.typeString, platform);
      return ok({
        platform,
        typeString,
        isOptional: false,
      });
    }

    case 'optional': {
      const baseResult = mapType(type.baseType, platform);
      if (baseResult.tag === 'err') return baseResult;

      // Special handling for optional function types
      // ((T) -> R)? instead of (T) -> R?
      let baseTypeString = baseResult.value.typeString;
      if (type.baseType.kind === 'function') {
        baseTypeString = `(${baseTypeString})`;
      }

      const typeString = mapOptional(baseTypeString, platform);
      return ok({
        platform,
        typeString,
        isOptional: true,
      });
    }

    case 'function': {
      // Map parameter types
      const paramResults = type.params.map((p) => mapType(p, platform));
      const paramErrors = paramResults.filter((r) => r.tag === 'err');
      if (paramErrors.length > 0) {
        return err(`Function parameter mapping failed: ${(paramErrors[0] as any).error}`);
      }

      const paramTypes = paramResults.map((r) => (r as any).value.typeString);

      // Map return type
      const returnResult = mapType(type.returnType, platform);
      if (returnResult.tag === 'err') return returnResult;

      const typeString = mapFunction(paramTypes, returnResult.value.typeString, platform);
      return ok({
        platform,
        typeString,
        isOptional: false,
      });
    }

    case 'object': {
      // For Phase 1, we don't inline object types - they should be defined as interfaces
      // Generate a placeholder name
      const typeString = 'AnonymousObject';
      return ok({
        platform,
        typeString,
        isOptional: false,
      });
    }

    case 'reference': {
      // Type reference - use the name directly
      // The actual type definition is handled separately
      const typeString = type.name;
      return ok({
        platform,
        typeString,
        isOptional: false,
      });
    }

    case 'union': {
      const typeResults = type.types.map((t) => mapType(t, platform));
      const typeErrors = typeResults.filter((r) => r.tag === 'err');
      if (typeErrors.length > 0) {
        return err(`Union type mapping failed: ${(typeErrors[0] as any).error}`);
      }

      const typeStrings = typeResults.map((r) => (r as any).value.typeString);
      const unionResult = mapUnion(typeStrings, platform);

      if (unionResult.tag === 'err') return err(unionResult.error);

      return ok({
        platform,
        typeString: unionResult.value,
        isOptional: false,
      });
    }

    case 'literal': {
      // Literal types map to their underlying primitive type
      const value = type.value;
      if (typeof value === 'string') {
        return mapType({ kind: 'primitive', name: 'string' }, platform);
      } else if (typeof value === 'number') {
        return mapType({ kind: 'primitive', name: 'number' }, platform);
      } else if (typeof value === 'boolean') {
        return mapType({ kind: 'primitive', name: 'boolean' }, platform);
      } else {
        return err('Unsupported literal type');
      }
    }

    default:
      return err(`Unsupported type kind: ${(type as any).kind}`);
  }
};

/**
 * Map multiple types (useful for component props)
 */
export const mapTypes = (
  types: readonly TSType[],
  platform: Platform
): Result<readonly MappedType[], string> => {
  const results = types.map((t) => mapType(t, platform));
  const errors = results.filter((r) => r.tag === 'err');

  if (errors.length > 0) {
    return err(`Type mapping failed: ${(errors[0] as any).error}`);
  }

  return ok(results.map((r) => (r as any).value));
};
