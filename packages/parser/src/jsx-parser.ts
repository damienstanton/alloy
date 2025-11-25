/**
 * JSX Parser
 *
 * Parses JSX elements into AST representation.
 * Handles: elements, attributes, children, expressions, conditional/list rendering
 */

import ts from 'typescript';
import type { Result, JSXElement, JSXAttribute, JSXChild, Expression } from '@alloy/core';
import { ok, err } from '@alloy/core';

/**
 * Parse JSX attribute value
 */
export const parseAttributeValue = (node: ts.JsxAttribute): Expression | string => {
  if (!node.initializer) {
    // Boolean attribute with no value means true
    return { kind: 'literal', value: true };
  }

  // String literal: className="btn"
  if (ts.isStringLiteral(node.initializer)) {
    return node.initializer.text;
  }

  // JSX expression: onClick={handler}
  if (ts.isJsxExpression(node.initializer)) {
    if (node.initializer.expression) {
      return parseExpression(node.initializer.expression);
    }
  }

  return { kind: 'literal', value: true };
};

/**
 * Parse JSX attributes
 */
export const parseAttributes = (attributes: ts.JsxAttributes): JSXAttribute[] => {
  const result: JSXAttribute[] = [];

  attributes.properties.forEach((prop) => {
    if (ts.isJsxAttribute(prop)) {
      const name = prop.name.getText();
      const value = parseAttributeValue(prop);
      result.push({ name, value });
    }
    // TODO: Handle spread attributes {...props}
  });

  return result;
};

/**
 * Parse expression node into Expression AST
 */
export const parseExpression = (node: ts.Expression): Expression => {
  // Identifier: x, myVar
  if (ts.isIdentifier(node)) {
    return { kind: 'identifier', name: node.text };
  }

  // Literals
  if (ts.isStringLiteral(node)) {
    return { kind: 'literal', value: node.text };
  }
  if (ts.isNumericLiteral(node)) {
    return { kind: 'literal', value: parseFloat(node.text) };
  }
  if (node.kind === ts.SyntaxKind.TrueKeyword) {
    return { kind: 'literal', value: true };
  }
  if (node.kind === ts.SyntaxKind.FalseKeyword) {
    return { kind: 'literal', value: false };
  }
  if (node.kind === ts.SyntaxKind.NullKeyword) {
    return { kind: 'literal', value: null };
  }

  // Binary expressions: a + b, a === b
  if (ts.isBinaryExpression(node)) {
    return {
      kind: 'binary',
      operator: node.operatorToken.getText(),
      left: parseExpression(node.left),
      right: parseExpression(node.right),
    };
  }

  // Unary expressions: !x, -n
  if (ts.isPrefixUnaryExpression(node)) {
    return {
      kind: 'unary',
      operator: node.operator === ts.SyntaxKind.ExclamationToken ? '!' : '-',
      operand: parseExpression(node.operand),
    };
  }

  // Call expressions: func(), onClick()
  if (ts.isCallExpression(node)) {
    return {
      kind: 'call',
      callee: parseExpression(node.expression),
      args: node.arguments.map((arg) => parseExpression(arg)),
    };
  }

  // Property access: obj.prop
  if (ts.isPropertyAccessExpression(node)) {
    return {
      kind: 'member',
      object: parseExpression(node.expression),
      property: node.name.text,
    };
  }

  // Conditional: cond ? a : b
  if (ts.isConditionalExpression(node)) {
    return {
      kind: 'conditional',
      test: parseExpression(node.condition),
      consequent: parseExpression(node.whenTrue),
      alternate: parseExpression(node.whenFalse),
    };
  }

  // Arrow function: (x) => x + 1
  if (ts.isArrowFunction(node)) {
    const params = node.parameters.map((p) => {
      if (ts.isIdentifier(p.name)) {
        return p.name.text;
      }
      return 'param';
    });

    let body: Expression;
    if (ts.isBlock(node.body)) {
      // For now, represent block as identifier
      body = { kind: 'identifier', name: '__block__' };
    } else {
      body = parseExpression(node.body);
    }

    return {
      kind: 'arrow',
      params,
      body,
    };
  }

  // Object literal: { key: value }
  if (ts.isObjectLiteralExpression(node)) {
    const properties = node.properties.map((prop) => {
      if (ts.isPropertyAssignment(prop)) {
        const key = prop.name.getText();
        const value = parseExpression(prop.initializer);
        return { key, value };
      }
      return { key: 'unknown', value: { kind: 'literal' as const, value: null } };
    });

    return {
      kind: 'object',
      properties,
    };
  }

  // Array literal: [1, 2, 3]
  if (ts.isArrayLiteralExpression(node)) {
    return {
      kind: 'array',
      elements: node.elements.map((el) => parseExpression(el)),
    };
  }

  // JSX element as expression
  if (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node)) {
    const jsxResult = parseJSXElement(node);
    if (jsxResult.tag === 'ok') {
      return { kind: 'jsx', element: jsxResult.value };
    }
  }

  // Default: return identifier with raw text
  return { kind: 'identifier', name: node.getText() };
};

/**
 * Parse JSX children
 */
export const parseJSXChildren = (children: ts.NodeArray<ts.JsxChild>): JSXChild[] => {
  const result: JSXChild[] = [];

  children.forEach((child) => {
    // JSX element: <div>...</div>
    if (ts.isJsxElement(child) || ts.isJsxSelfClosingElement(child)) {
      const elementResult = parseJSXElement(child);
      if (elementResult.tag === 'ok') {
        result.push({ kind: 'element', element: elementResult.value });
      }
    }

    // JSX text: plain text content
    else if (ts.isJsxText(child)) {
      const text = child.text.trim();
      if (text.length > 0) {
        result.push({ kind: 'text', text });
      }
    }

    // JSX expression: {expression}
    else if (ts.isJsxExpression(child)) {
      if (child.expression) {
        const expr = parseExpression(child.expression);
        result.push({ kind: 'expression', expression: expr });
      }
    }

    // JSX fragment: <>...</>
    else if (ts.isJsxFragment(child)) {
      // Parse fragment children recursively
      const fragmentChildren = parseJSXChildren(child.children);
      result.push(...fragmentChildren);
    }
  });

  return result;
};

/**
 * Parse JSX element into JSXElement AST
 */
export const parseJSXElement = (
  node: ts.JsxElement | ts.JsxSelfClosingElement
): Result<JSXElement, string> => {
  let tagName: string;
  let attributes: JSXAttribute[];
  let children: JSXChild[];
  let selfClosing: boolean;

  if (ts.isJsxSelfClosingElement(node)) {
    // Self-closing: <Component />
    tagName = node.tagName.getText();
    attributes = parseAttributes(node.attributes);
    children = [];
    selfClosing = true;
  } else {
    // Regular element: <Component>...</Component>
    tagName = node.openingElement.tagName.getText();
    attributes = parseAttributes(node.openingElement.attributes);
    children = parseJSXChildren(node.children);
    selfClosing = false;
  }

  return ok({
    kind: 'jsx-element',
    tagName,
    attributes,
    children,
    selfClosing,
  });
};

/**
 * Extract JSX tree from component body
 * Looks for return statement or direct JSX expression in arrow function
 */
export const extractJSXFromComponent = (
  node: ts.VariableDeclaration
): Result<JSXElement, string> => {
  if (!node.initializer) {
    return err('Component has no initializer');
  }

  if (!ts.isArrowFunction(node.initializer)) {
    return err('Component is not an arrow function');
  }

  const arrowFunc = node.initializer;

  // Unwrap parenthesized expressions: () => (<div />)
  let body = arrowFunc.body;
  if (ts.isParenthesizedExpression(body)) {
    body = body.expression;
  }

  // Direct JSX return: () => <div />
  if (ts.isJsxElement(body) || ts.isJsxSelfClosingElement(body) || ts.isJsxFragment(body)) {
    if (ts.isJsxFragment(body)) {
      // Handle fragment: <>...</>
      const children = parseJSXChildren(body.children);
      return ok({
        kind: 'jsx-element',
        tagName: 'Fragment',
        attributes: [],
        children,
        selfClosing: false,
      });
    }
    return parseJSXElement(body);
  }

  // Block with return statement: () => { return <div />; }
  if (ts.isBlock(body)) {
    for (const statement of body.statements) {
      if (ts.isReturnStatement(statement) && statement.expression) {
        let expr = statement.expression;

        // Unwrap parentheses in return
        if (ts.isParenthesizedExpression(expr)) {
          expr = expr.expression;
        }

        if (ts.isJsxElement(expr) || ts.isJsxSelfClosingElement(expr)) {
          return parseJSXElement(expr);
        }
        if (ts.isJsxFragment(expr)) {
          const children = parseJSXChildren(expr.children);
          return ok({
            kind: 'jsx-element',
            tagName: 'Fragment',
            attributes: [],
            children,
            selfClosing: false,
          });
        }
      }
    }
  }

  return err('No JSX found in component body');
};
