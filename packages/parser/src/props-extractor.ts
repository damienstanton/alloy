/**
 * Props Extractor
 *
 * Extracts prop definitions from TypeScript type annotations.
 * Handles: interface Props, type Props, inline types, React.FC<Props>
 */

import ts from 'typescript';

import type { Result, TSType, PropDefinition } from '@alloy/core';
import { ok, err } from '@alloy/core';

/**
 * Convert TypeScript AST type node to our TSType representation
 */
export const convertTSType = (typeNode: ts.TypeNode): TSType => {
  // Primitive types
  if (typeNode.kind === ts.SyntaxKind.StringKeyword) {
    return { kind: 'primitive', name: 'string' };
  }
  if (typeNode.kind === ts.SyntaxKind.NumberKeyword) {
    return { kind: 'primitive', name: 'number' };
  }
  if (typeNode.kind === ts.SyntaxKind.BooleanKeyword) {
    return { kind: 'primitive', name: 'boolean' };
  }
  if (typeNode.kind === ts.SyntaxKind.VoidKeyword) {
    return { kind: 'primitive', name: 'void' };
  }
  if (typeNode.kind === ts.SyntaxKind.NullKeyword) {
    return { kind: 'primitive', name: 'null' };
  }
  if (typeNode.kind === ts.SyntaxKind.UndefinedKeyword) {
    return { kind: 'primitive', name: 'undefined' };
  }

  // Array type
  if (ts.isArrayTypeNode(typeNode)) {
    return {
      kind: 'array',
      elementType: convertTSType(typeNode.elementType),
    };
  }

  // Union type
  if (ts.isUnionTypeNode(typeNode)) {
    return {
      kind: 'union',
      types: typeNode.types.map(convertTSType),
    };
  }

  // Type reference (custom types, interfaces, etc.)
  if (ts.isTypeReferenceNode(typeNode)) {
    const name = typeNode.typeName.getText();
    return { kind: 'reference', name };
  }

  // Literal types
  if (ts.isLiteralTypeNode(typeNode)) {
    const literal = typeNode.literal;
    if (ts.isStringLiteral(literal)) {
      return { kind: 'literal', value: literal.text };
    }
    if (ts.isNumericLiteral(literal)) {
      return { kind: 'literal', value: parseFloat(literal.text) };
    }
    if (literal.kind === ts.SyntaxKind.TrueKeyword) {
      return { kind: 'literal', value: true };
    }
    if (literal.kind === ts.SyntaxKind.FalseKeyword) {
      return { kind: 'literal', value: false };
    }
  }

  // Function type
  if (ts.isFunctionTypeNode(typeNode)) {
    const params = typeNode.parameters.map((p) =>
      p.type ? convertTSType(p.type) : { kind: 'primitive' as const, name: 'unknown' as const }
    );
    const returnType = convertTSType(typeNode.type);
    return {
      kind: 'function',
      params,
      returnType,
    };
  }

  // Default: treat as reference with the raw text
  return { kind: 'reference', name: typeNode.getText() };
};

/**
 * Extract props type reference from React.FC or FunctionComponent generic
 */
export const extractPropsTypeRef = (node: ts.VariableDeclaration): string | undefined => {
  if (!node.type) return undefined;

  // Check for React.FC<PropsType> or React.FunctionComponent<PropsType>
  if (ts.isTypeReferenceNode(node.type)) {
    const typeName = node.type.typeName;

    // Check if it's React.FC or React.FunctionComponent
    if (ts.isQualifiedName(typeName)) {
      const right = typeName.right.text;
      if (right === 'FC' || right === 'FunctionComponent') {
        // Extract generic type argument
        if (node.type.typeArguments && node.type.typeArguments.length > 0) {
          const typeArg = node.type.typeArguments[0];
          if (typeArg && ts.isTypeReferenceNode(typeArg) && ts.isIdentifier(typeArg.typeName)) {
            return typeArg.typeName.text;
          }
        }
      }
    }
  }

  return undefined;
};

/**
 * Extract props from arrow function parameters
 */
export const extractPropsFromParams = (node: ts.VariableDeclaration): string | undefined => {
  if (!node.initializer) return undefined;

  if (ts.isArrowFunction(node.initializer)) {
    const params = node.initializer.parameters;
    if (params.length > 0) {
      const firstParam = params[0];
      if (firstParam && firstParam.type) {
        // Check for inline object type
        if (ts.isTypeLiteralNode(firstParam.type)) {
          return '__inline__'; // Special marker for inline types
        }
        // Check for type reference
        if (ts.isTypeReferenceNode(firstParam.type) && ts.isIdentifier(firstParam.type.typeName)) {
          return firstParam.type.typeName.text;
        }
      }
    }
  }

  return undefined;
};

/**
 * Find interface or type alias declaration by name
 */
export const findTypeDeclaration = (
  sourceFile: ts.SourceFile,
  typeName: string
): ts.InterfaceDeclaration | ts.TypeAliasDeclaration | undefined => {
  let found: ts.InterfaceDeclaration | ts.TypeAliasDeclaration | undefined;

  ts.forEachChild(sourceFile, (node) => {
    if (ts.isInterfaceDeclaration(node) && node.name.text === typeName) {
      found = node;
    }
    if (ts.isTypeAliasDeclaration(node) && node.name.text === typeName) {
      found = node;
    }
  });

  return found;
};

/**
 * Parse properties from interface declaration
 */
export const parseInterfaceProps = (
  node: ts.InterfaceDeclaration
): Result<PropDefinition[], string> => {
  const props: PropDefinition[] = [];

  for (const member of node.members) {
    if (ts.isPropertySignature(member)) {
      const name = member.name?.getText();
      if (!name) continue;

      const optional = member.questionToken !== undefined;
      const typeNode = member.type;

      const type: TSType = typeNode
        ? convertTSType(typeNode)
        : { kind: 'reference', name: 'unknown' };

      props.push({
        name,
        type,
        optional,
      });
    }
  }

  return ok(props);
};

/**
 * Parse properties from type alias declaration
 */
export const parseTypeAliasProps = (
  node: ts.TypeAliasDeclaration
): Result<PropDefinition[], string> => {
  // Type alias must resolve to object type
  if (!ts.isTypeLiteralNode(node.type)) {
    return err(`Type alias "${node.name.text}" does not resolve to object type`);
  }

  const props: PropDefinition[] = [];

  for (const member of node.type.members) {
    if (ts.isPropertySignature(member)) {
      const name = member.name?.getText();
      if (!name) continue;

      const optional = member.questionToken !== undefined;
      const typeNode = member.type;

      const type: TSType = typeNode
        ? convertTSType(typeNode)
        : { kind: 'reference', name: 'unknown' };

      props.push({
        name,
        type,
        optional,
      });
    }
  }

  return ok(props);
};

/**
 * Parse inline props from arrow function parameter
 */
export const parseInlineProps = (
  node: ts.VariableDeclaration
): Result<PropDefinition[], string> => {
  if (!node.initializer || !ts.isArrowFunction(node.initializer)) {
    return err('Not an arrow function');
  }

  const params = node.initializer.parameters;
  if (params.length === 0) {
    return ok([]); // No props
  }

  const firstParam = params[0];
  if (!firstParam || !firstParam.type || !ts.isTypeLiteralNode(firstParam.type)) {
    return ok([]); // No inline type
  }

  const props: PropDefinition[] = [];

  for (const member of firstParam.type.members) {
    if (ts.isPropertySignature(member)) {
      const name = member.name?.getText();
      if (!name) continue;

      const optional = member.questionToken !== undefined;
      const typeNode = member.type;

      const type: TSType = typeNode
        ? convertTSType(typeNode)
        : { kind: 'reference', name: 'unknown' };

      props.push({
        name,
        type,
        optional,
      });
    }
  }

  return ok(props);
};

/**
 * Extract all props for a component
 * Strategy:
 * 1. Check React.FC<PropsType> generic
 * 2. Check arrow function parameter type
 * 3. Find referenced interface/type in source file
 * 4. Parse props from declaration
 */
export const extractComponentProps = (
  node: ts.VariableDeclaration,
  sourceFile: ts.SourceFile
): Result<PropDefinition[], string> => {
  // Try React.FC<PropsType> first
  const fcPropsType = extractPropsTypeRef(node);
  if (fcPropsType) {
    const typeDecl = findTypeDeclaration(sourceFile, fcPropsType);
    if (typeDecl) {
      if (ts.isInterfaceDeclaration(typeDecl)) {
        return parseInterfaceProps(typeDecl);
      }
      if (ts.isTypeAliasDeclaration(typeDecl)) {
        return parseTypeAliasProps(typeDecl);
      }
    }
    return err(`Props type "${fcPropsType}" not found in source file`);
  }

  // Try arrow function parameter type
  const paramPropsType = extractPropsFromParams(node);
  if (paramPropsType === '__inline__') {
    return parseInlineProps(node);
  }
  if (paramPropsType) {
    const typeDecl = findTypeDeclaration(sourceFile, paramPropsType);
    if (typeDecl) {
      if (ts.isInterfaceDeclaration(typeDecl)) {
        return parseInterfaceProps(typeDecl);
      }
      if (ts.isTypeAliasDeclaration(typeDecl)) {
        return parseTypeAliasProps(typeDecl);
      }
    }
    return err(`Props type "${paramPropsType}" not found in source file`);
  }

  // No props found
  return ok([]);
};
