// Import/Export analysis
// Parse import statements and build module dependencies

import ts from 'typescript';
import type { Result, ImportDeclaration, ImportSpecifier, SourceLocation } from '@alloy/core';
import { ok, err } from '@alloy/core';

/**
 * Extract source location from TypeScript node
 */
const getSourceLocation = (node: ts.Node, sourceFile: ts.SourceFile): SourceLocation => {
  const { line, character } = sourceFile.getLineAndCharacterOfPosition(node.getStart());
  return {
    file: sourceFile.fileName,
    line: line + 1,
    column: character + 1,
  };
};

/**
 * Parse an import specifier
 */
const parseImportSpecifier = (
  spec: ts.ImportClause | ts.NamedImportBindings | ts.ImportSpecifier
): ImportSpecifier | null => {
  // Default import: import React from 'react'
  if (ts.isImportClause(spec) && spec.name) {
    return {
      kind: 'default',
      local: spec.name.text,
    };
  }

  // Namespace import: import * as React from 'react'
  if (ts.isNamespaceImport(spec)) {
    return {
      kind: 'namespace',
      local: spec.name.text,
    };
  }

  // Named import: import { useState } from 'react'
  if (ts.isImportSpecifier(spec)) {
    const imported = spec.propertyName?.text ?? spec.name.text;
    const local = spec.name.text;
    return {
      kind: 'named',
      imported,
      local,
    };
  }

  return null;
};

/**
 * Parse import declaration
 */
export const parseImportDeclaration = (
  node: ts.ImportDeclaration,
  sourceFile: ts.SourceFile
): Result<ImportDeclaration, string> => {
  // Extract module specifier (the string after 'from')
  if (!ts.isStringLiteral(node.moduleSpecifier)) {
    return err('Import must have a string literal module specifier');
  }

  const source = node.moduleSpecifier.text;
  const specifiers: ImportSpecifier[] = [];

  // Parse import clause
  const clause = node.importClause;
  if (!clause) {
    // Side-effect import: import 'styles.css'
    return ok({
      kind: 'import',
      source,
      specifiers: [],
      loc: getSourceLocation(node, sourceFile),
    });
  }

  // Default import
  if (clause.name) {
    const spec = parseImportSpecifier(clause);
    if (spec) specifiers.push(spec);
  }

  // Named or namespace imports
  if (clause.namedBindings) {
    if (ts.isNamespaceImport(clause.namedBindings)) {
      const spec = parseImportSpecifier(clause.namedBindings);
      if (spec) specifiers.push(spec);
    } else if (ts.isNamedImports(clause.namedBindings)) {
      for (const element of clause.namedBindings.elements) {
        const spec = parseImportSpecifier(element);
        if (spec) specifiers.push(spec);
      }
    }
  }

  return ok({
    kind: 'import',
    source,
    specifiers,
    loc: getSourceLocation(node, sourceFile),
  });
};

/**
 * Extract all imports from a source file
 */
export const extractImports = (source: string): Result<ImportDeclaration[], string> => {
  const sourceFile = ts.createSourceFile(
    'temp.tsx',
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX
  );

  const imports: ImportDeclaration[] = [];
  const errors: string[] = [];

  const visit = (node: ts.Node) => {
    if (ts.isImportDeclaration(node)) {
      const result = parseImportDeclaration(node, sourceFile);
      if (result.tag === 'ok') {
        imports.push(result.value);
      } else {
        errors.push(result.error);
      }
    }
    ts.forEachChild(node, visit);
  };

  visit(sourceFile);

  if (errors.length > 0) {
    return err(`Import parsing errors: ${errors.join(', ')}`);
  }

  return ok(imports);
};

/**
 * Determine if an import is a component dependency
 * (imports from local files, not node_modules)
 */
export const isLocalImport = (source: string): boolean => {
  return source.startsWith('.') || source.startsWith('/');
};

/**
 * Extract component names from imports
 * Assumes components are PascalCase identifiers
 */
export const extractComponentImports = (imports: ImportDeclaration[]): string[] => {
  const componentNames: string[] = [];

  for (const imp of imports) {
    if (!isLocalImport(imp.source)) continue;

    for (const spec of imp.specifiers) {
      const name = spec.kind === 'default' ? spec.local : spec.local;
      // Check if name is PascalCase (component convention)
      if (name && /^[A-Z]/.test(name)) {
        componentNames.push(name);
      }
    }
  }

  return componentNames;
};
