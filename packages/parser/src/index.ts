// Parser package exports
// TSX → AST parser using Babel

/**
 * Alloy Parser
 * Parses TSX components into intermediate AST representation
 */

export const VERSION = '0.1.0-alpha';

// Component detection
export {
  parseComponents,
  isFunctionalComponent,
  isJsxReturningFunction,
  getComponentName,
  getExportType,
} from './component-detector.js';

// Props extraction
export {
  extractComponentProps,
  extractPropsTypeRef,
  extractPropsFromParams,
  findTypeDeclaration,
  parseInterfaceProps,
  parseTypeAliasProps,
  parseInlineProps,
  convertTSType,
} from './props-extractor.js';

// JSX parsing
export {
  parseJSXElement,
  parseJSXChildren,
  parseAttributes,
  parseAttributeValue,
  parseExpression,
  extractJSXFromComponent,
} from './jsx-parser.js';

// Import/Export analysis
export {
  parseImportDeclaration,
  extractImports,
  isLocalImport,
  extractComponentImports,
} from './import-analyzer.js';
