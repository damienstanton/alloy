// Component detection utilities
// Parse functional components from TSX using TypeScript Compiler API

import ts from 'typescript';
import type { Result, Component, SourceLocation } from '@alloy/core';
import { ok, err } from '@alloy/core';
import { extractComponentProps } from './props-extractor.js';
import { extractJSXFromComponent } from './jsx-parser.js';

/**
 * Extract source location from TypeScript node
 */
const getSourceLocation = (node: ts.Node, sourceFile: ts.SourceFile): SourceLocation => {
  const { line, character } = sourceFile.getLineAndCharacterOfPosition(node.getStart());
  return {
    file: sourceFile.fileName,
    line: line + 1, // TypeScript uses 0-based, we use 1-based
    column: character + 1,
  };
};

/**
 * Check if a variable declaration is a React functional component
 * Detects: const MyComponent: React.FC<Props> = ...
 */
export const isFunctionalComponent = (node: ts.VariableDeclaration): boolean => {
  if (!node.type) return false;

  // Check if type annotation references React.FC or React.FunctionComponent
  const typeText = node.type.getText();
  return (
    typeText.includes('React.FC') ||
    typeText.includes('React.FunctionComponent') ||
    typeText.includes('FC<') ||
    typeText.includes('FunctionComponent<')
  );
};

/**
 * Check if an arrow function returns JSX
 */
export const isJsxReturningFunction = (node: ts.Node): boolean => {
  if (ts.isArrowFunction(node) || ts.isFunctionExpression(node)) {
    let body = node.body;

    // Unwrap parentheses: () => (<div>...</div>)
    if (ts.isParenthesizedExpression(body)) {
      body = body.expression;
    }

    // Direct JSX return: () => <div>...</div>
    if (ts.isJsxElement(body) || ts.isJsxSelfClosingElement(body) || ts.isJsxFragment(body)) {
      return true;
    }

    // Block with return statement
    if (ts.isBlock(body)) {
      let hasJsxReturn = false;
      ts.forEachChild(body, (child) => {
        if (ts.isReturnStatement(child) && child.expression) {
          let expr = child.expression;
          // Unwrap parentheses in return: return (<div>...</div>)
          if (ts.isParenthesizedExpression(expr)) {
            expr = expr.expression;
          }
          if (ts.isJsxElement(expr) || ts.isJsxSelfClosingElement(expr) || ts.isJsxFragment(expr)) {
            hasJsxReturn = true;
          }
        }
      });
      return hasJsxReturn;
    }
  }
  return false;
};

/**
 * Extract component name from variable declaration
 */
export const getComponentName = (node: ts.VariableDeclaration): string => {
  if (ts.isIdentifier(node.name)) {
    return node.name.text;
  }
  return '';
};

/**
 * Determines the export type for a component.
 * Checks if the node is associated with a default or named export.
 */
export const getExportType = (
  node: ts.VariableDeclaration,
  sourceFile: ts.SourceFile
): 'default' | 'named' | 'none' => {
  const componentName = getComponentName(node);

  // Walk the source file to find export declarations
  let exportType: 'default' | 'named' | 'none' = 'none';

  ts.forEachChild(sourceFile, (child) => {
    // Check for: export default ComponentName
    if (ts.isExportAssignment(child)) {
      if (child.expression && ts.isIdentifier(child.expression)) {
        if (child.expression.text === componentName) {
          exportType = 'default';
        }
      }
    }

    // Check for: export { ComponentName }
    if (ts.isExportDeclaration(child) && child.exportClause) {
      if (ts.isNamedExports(child.exportClause)) {
        child.exportClause.elements.forEach((element) => {
          if (element.name.text === componentName) {
            exportType = 'named';
          }
        });
      }
    }
  });

  // Check if the variable statement itself has an export modifier
  const variableStatement = node.parent?.parent;
  if (variableStatement && ts.isVariableStatement(variableStatement)) {
    const modifiers = ts.getModifiers(variableStatement);
    if (modifiers) {
      const hasExport = modifiers.some((mod) => mod.kind === ts.SyntaxKind.ExportKeyword);
      if (hasExport && exportType === 'none') {
        exportType = 'named';
      }
    }
  }

  return exportType;
};

/**
 * Parse functional component from variable declaration
 */
export const parseFunctionalComponent = (
  node: ts.VariableDeclaration,
  sourceFile: ts.SourceFile
): Result<Partial<Component>, string> => {
  const name = getComponentName(node);
  if (!name) {
    return err('Component name could not be extracted');
  }

  // Validate component name starts with uppercase (React convention)
  if (!/^[A-Z]/.test(name)) {
    return err(`Component name "${name}" must start with uppercase letter`);
  }

  const loc = getSourceLocation(node, sourceFile);
  const exportType = getExportType(node, sourceFile);

  // Extract props
  const propsResult = extractComponentProps(node, sourceFile);
  if (propsResult.tag === 'err') {
    return err(propsResult.error);
  }

  // Extract JSX body
  const jsxResult = extractJSXFromComponent(node);
  if (jsxResult.tag === 'err') {
    return err(jsxResult.error);
  }

  return ok({
    name,
    kind: 'component' as const,
    loc,
    exportType,
    props: propsResult.value,
    body: {
      hooks: [], // Will be populated by hooks parser
      jsx: jsxResult.value,
    },
  });
};

/**
 * Parse all functional components from a source file
 */
export const findFunctionalComponents = (
  sourceFile: ts.SourceFile
): Result<Array<Partial<Component>>, string> => {
  const components: Array<Partial<Component>> = [];
  const errors: string[] = [];

  const visit = (node: ts.Node): void => {
    if (ts.isVariableStatement(node)) {
      node.declarationList.declarations.forEach((declaration) => {
        if (isFunctionalComponent(declaration)) {
          const result = parseFunctionalComponent(declaration, sourceFile);
          if (result.tag === 'ok') {
            components.push(result.value);
          } else {
            errors.push(result.error);
          }
        } else if (declaration.initializer && isJsxReturningFunction(declaration.initializer)) {
          // Arrow function component without explicit React.FC type
          const result = parseFunctionalComponent(declaration, sourceFile);
          if (result.tag === 'ok') {
            components.push(result.value);
          } else {
            errors.push(result.error);
          }
        }
      });
    }

    ts.forEachChild(node, visit);
  };

  visit(sourceFile);

  if (errors.length > 0) {
    return err(errors.join('; '));
  }

  return ok(components);
};

/**
 * Parse TSX source code and extract functional components
 */
export const parseComponents = (
  source: string,
  fileName: string = 'component.tsx'
): Result<Array<Partial<Component>>, string> => {
  const sourceFile = ts.createSourceFile(
    fileName,
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX
  );

  return findFunctionalComponents(sourceFile);
};
