// Analyzer package exports
// Type mapping, dependency analysis, state detection, layout analysis

export const version = '0.1.0-alpha';

// Type mapping
export {
  mapPrimitive,
  mapArray,
  mapOptional,
  mapFunction,
  mapObject,
  mapUnion,
  mapType,
  mapTypes,
  type Platform,
  type MappedType,
} from './type-mapper.js';
