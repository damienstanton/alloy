import { describe, it, expect } from 'vitest';
import {
  parseAttributeValue,
  parseAttributes,
  parseExpression,
  parseJSXElement,
  extractJSXFromComponent,
} from './jsx-parser.js';
import ts from 'typescript';

describe('JSX Parser', () => {
  describe('parseAttributeValue', () => {
    it('parses string literal attribute', () => {
      const source = `<button className="btn" />`;
      const sourceFile = ts.createSourceFile(
        'test.tsx',
        source,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX
      );

      let value: any;
      ts.forEachChild(sourceFile, (node) => {
        if (ts.isExpressionStatement(node) && ts.isJsxSelfClosingElement(node.expression)) {
          const attr = node.expression.attributes.properties[0];
          if (attr && ts.isJsxAttribute(attr)) {
            value = parseAttributeValue(attr);
          }
        }
      });

      expect(value).toBe('btn');
    });

    it('parses boolean attribute', () => {
      const source = `<button disabled />`;
      const sourceFile = ts.createSourceFile(
        'test.tsx',
        source,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX
      );

      let value: any;
      ts.forEachChild(sourceFile, (node) => {
        if (ts.isExpressionStatement(node) && ts.isJsxSelfClosingElement(node.expression)) {
          const attr = node.expression.attributes.properties[0];
          if (attr && ts.isJsxAttribute(attr)) {
            value = parseAttributeValue(attr);
          }
        }
      });

      expect(value).toEqual({ kind: 'literal', value: true });
    });

    it('parses expression attribute', () => {
      const source = `<button onClick={handler} />`;
      const sourceFile = ts.createSourceFile(
        'test.tsx',
        source,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX
      );

      let value: any;
      ts.forEachChild(sourceFile, (node) => {
        if (ts.isExpressionStatement(node) && ts.isJsxSelfClosingElement(node.expression)) {
          const attr = node.expression.attributes.properties[0];
          if (attr && ts.isJsxAttribute(attr)) {
            value = parseAttributeValue(attr);
          }
        }
      });

      expect(value).toEqual({ kind: 'identifier', name: 'handler' });
    });
  });

  describe('parseAttributes', () => {
    it('parses multiple attributes', () => {
      const source = `<button className="btn" disabled onClick={handler} />`;
      const sourceFile = ts.createSourceFile(
        'test.tsx',
        source,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX
      );

      let attributes: any;
      ts.forEachChild(sourceFile, (node) => {
        if (ts.isExpressionStatement(node) && ts.isJsxSelfClosingElement(node.expression)) {
          attributes = parseAttributes(node.expression.attributes);
        }
      });

      expect(attributes).toHaveLength(3);
      expect(attributes[0].name).toBe('className');
      expect(attributes[0].value).toBe('btn');
      expect(attributes[1].name).toBe('disabled');
      expect(attributes[2].name).toBe('onClick');
    });
  });

  describe('parseExpression', () => {
    it('parses identifier', () => {
      const source = `const x = myVar;`;
      const sourceFile = ts.createSourceFile('test.ts', source, ts.ScriptTarget.Latest, true);

      let expr: any;
      ts.forEachChild(sourceFile, (node) => {
        if (ts.isVariableStatement(node)) {
          const decl = node.declarationList.declarations[0];
          if (decl?.initializer) {
            expr = parseExpression(decl.initializer);
          }
        }
      });

      expect(expr).toEqual({ kind: 'identifier', name: 'myVar' });
    });

    it('parses string literal', () => {
      const source = `const x = "hello";`;
      const sourceFile = ts.createSourceFile('test.ts', source, ts.ScriptTarget.Latest, true);

      let expr: any;
      ts.forEachChild(sourceFile, (node) => {
        if (ts.isVariableStatement(node)) {
          const decl = node.declarationList.declarations[0];
          if (decl?.initializer) {
            expr = parseExpression(decl.initializer);
          }
        }
      });

      expect(expr).toEqual({ kind: 'literal', value: 'hello' });
    });

    it('parses number literal', () => {
      const source = `const x = 42;`;
      const sourceFile = ts.createSourceFile('test.ts', source, ts.ScriptTarget.Latest, true);

      let expr: any;
      ts.forEachChild(sourceFile, (node) => {
        if (ts.isVariableStatement(node)) {
          const decl = node.declarationList.declarations[0];
          if (decl?.initializer) {
            expr = parseExpression(decl.initializer);
          }
        }
      });

      expect(expr).toEqual({ kind: 'literal', value: 42 });
    });

    it('parses boolean literals', () => {
      const source1 = `const x = true;`;
      const source2 = `const y = false;`;

      const sf1 = ts.createSourceFile('test.ts', source1, ts.ScriptTarget.Latest, true);
      const sf2 = ts.createSourceFile('test.ts', source2, ts.ScriptTarget.Latest, true);

      let expr1: any, expr2: any;

      ts.forEachChild(sf1, (node) => {
        if (ts.isVariableStatement(node)) {
          const decl = node.declarationList.declarations[0];
          if (decl?.initializer) {
            expr1 = parseExpression(decl.initializer);
          }
        }
      });

      ts.forEachChild(sf2, (node) => {
        if (ts.isVariableStatement(node)) {
          const decl = node.declarationList.declarations[0];
          if (decl?.initializer) {
            expr2 = parseExpression(decl.initializer);
          }
        }
      });

      expect(expr1).toEqual({ kind: 'literal', value: true });
      expect(expr2).toEqual({ kind: 'literal', value: false });
    });

    it('parses binary expression', () => {
      const source = `const x = a + b;`;
      const sourceFile = ts.createSourceFile('test.ts', source, ts.ScriptTarget.Latest, true);

      let expr: any;
      ts.forEachChild(sourceFile, (node) => {
        if (ts.isVariableStatement(node)) {
          const decl = node.declarationList.declarations[0];
          if (decl?.initializer) {
            expr = parseExpression(decl.initializer);
          }
        }
      });

      expect(expr).toEqual({
        kind: 'binary',
        operator: '+',
        left: { kind: 'identifier', name: 'a' },
        right: { kind: 'identifier', name: 'b' },
      });
    });

    it('parses conditional expression', () => {
      const source = `const x = cond ? a : b;`;
      const sourceFile = ts.createSourceFile('test.ts', source, ts.ScriptTarget.Latest, true);

      let expr: any;
      ts.forEachChild(sourceFile, (node) => {
        if (ts.isVariableStatement(node)) {
          const decl = node.declarationList.declarations[0];
          if (decl?.initializer) {
            expr = parseExpression(decl.initializer);
          }
        }
      });

      expect(expr.kind).toBe('conditional');
      expect(expr.test).toEqual({ kind: 'identifier', name: 'cond' });
      expect(expr.consequent).toEqual({ kind: 'identifier', name: 'a' });
      expect(expr.alternate).toEqual({ kind: 'identifier', name: 'b' });
    });

    it('parses call expression', () => {
      const source = `const x = func();`;
      const sourceFile = ts.createSourceFile('test.ts', source, ts.ScriptTarget.Latest, true);

      let expr: any;
      ts.forEachChild(sourceFile, (node) => {
        if (ts.isVariableStatement(node)) {
          const decl = node.declarationList.declarations[0];
          if (decl?.initializer) {
            expr = parseExpression(decl.initializer);
          }
        }
      });

      expect(expr.kind).toBe('call');
      expect(expr.callee).toEqual({ kind: 'identifier', name: 'func' });
      expect(expr.args).toEqual([]);
    });

    it('parses property access', () => {
      const source = `const x = obj.prop;`;
      const sourceFile = ts.createSourceFile('test.ts', source, ts.ScriptTarget.Latest, true);

      let expr: any;
      ts.forEachChild(sourceFile, (node) => {
        if (ts.isVariableStatement(node)) {
          const decl = node.declarationList.declarations[0];
          if (decl?.initializer) {
            expr = parseExpression(decl.initializer);
          }
        }
      });

      expect(expr).toEqual({
        kind: 'member',
        object: { kind: 'identifier', name: 'obj' },
        property: 'prop',
      });
    });

    it('parses array literal', () => {
      const source = `const x = [1, 2, 3];`;
      const sourceFile = ts.createSourceFile('test.ts', source, ts.ScriptTarget.Latest, true);

      let expr: any;
      ts.forEachChild(sourceFile, (node) => {
        if (ts.isVariableStatement(node)) {
          const decl = node.declarationList.declarations[0];
          if (decl?.initializer) {
            expr = parseExpression(decl.initializer);
          }
        }
      });

      expect(expr.kind).toBe('array');
      expect(expr.elements).toHaveLength(3);
      expect(expr.elements[0]).toEqual({ kind: 'literal', value: 1 });
    });
  });

  describe('parseJSXElement', () => {
    it('parses self-closing element', () => {
      const source = `<button />`;
      const sourceFile = ts.createSourceFile(
        'test.tsx',
        source,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX
      );

      let result: any;
      ts.forEachChild(sourceFile, (node) => {
        if (ts.isExpressionStatement(node) && ts.isJsxSelfClosingElement(node.expression)) {
          result = parseJSXElement(node.expression);
        }
      });

      expect(result.tag).toBe('ok');
      if (result.tag === 'ok') {
        expect(result.value.tagName).toBe('button');
        expect(result.value.selfClosing).toBe(true);
        expect(result.value.children).toHaveLength(0);
      }
    });

    it('parses element with attributes', () => {
      const source = `<button className="btn" disabled />`;
      const sourceFile = ts.createSourceFile(
        'test.tsx',
        source,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX
      );

      let result: any;
      ts.forEachChild(sourceFile, (node) => {
        if (ts.isExpressionStatement(node) && ts.isJsxSelfClosingElement(node.expression)) {
          result = parseJSXElement(node.expression);
        }
      });

      expect(result.tag).toBe('ok');
      if (result.tag === 'ok') {
        expect(result.value.attributes).toHaveLength(2);
        expect(result.value.attributes[0]?.name).toBe('className');
      }
    });

    it('parses element with text child', () => {
      const source = `<div>Hello World</div>`;
      const sourceFile = ts.createSourceFile(
        'test.tsx',
        source,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX
      );

      let result: any;
      ts.forEachChild(sourceFile, (node) => {
        if (ts.isExpressionStatement(node) && ts.isJsxElement(node.expression)) {
          result = parseJSXElement(node.expression);
        }
      });

      expect(result.tag).toBe('ok');
      if (result.tag === 'ok') {
        expect(result.value.children).toHaveLength(1);
        expect(result.value.children[0]?.kind).toBe('text');
        if (result.value.children[0]?.kind === 'text') {
          expect(result.value.children[0].text).toBe('Hello World');
        }
      }
    });

    it('parses element with expression child', () => {
      const source = `<div>{count}</div>`;
      const sourceFile = ts.createSourceFile(
        'test.tsx',
        source,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX
      );

      let result: any;
      ts.forEachChild(sourceFile, (node) => {
        if (ts.isExpressionStatement(node) && ts.isJsxElement(node.expression)) {
          result = parseJSXElement(node.expression);
        }
      });

      expect(result.tag).toBe('ok');
      if (result.tag === 'ok') {
        expect(result.value.children).toHaveLength(1);
        expect(result.value.children[0]?.kind).toBe('expression');
      }
    });

    it('parses nested elements', () => {
      const source = `<div><span>Text</span></div>`;
      const sourceFile = ts.createSourceFile(
        'test.tsx',
        source,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX
      );

      let result: any;
      ts.forEachChild(sourceFile, (node) => {
        if (ts.isExpressionStatement(node) && ts.isJsxElement(node.expression)) {
          result = parseJSXElement(node.expression);
        }
      });

      expect(result.tag).toBe('ok');
      if (result.tag === 'ok') {
        expect(result.value.tagName).toBe('div');
        expect(result.value.children).toHaveLength(1);
        expect(result.value.children[0]?.kind).toBe('element');
        if (result.value.children[0]?.kind === 'element') {
          expect(result.value.children[0].element.tagName).toBe('span');
        }
      }
    });
  });

  describe('extractJSXFromComponent', () => {
    it('extracts JSX from direct return', () => {
      const source = `const Button = () => <button>Click</button>;`;
      const sourceFile = ts.createSourceFile(
        'test.tsx',
        source,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX
      );

      let result: any;
      ts.forEachChild(sourceFile, (node) => {
        if (ts.isVariableStatement(node)) {
          const decl = node.declarationList.declarations[0];
          if (decl) {
            result = extractJSXFromComponent(decl);
          }
        }
      });

      expect(result.tag).toBe('ok');
      if (result.tag === 'ok') {
        expect(result.value.tagName).toBe('button');
        expect(result.value.children).toHaveLength(1);
      }
    });

    it('extracts JSX from block with return', () => {
      const source = `const Button = () => { return <button>Click</button>; };`;
      const sourceFile = ts.createSourceFile(
        'test.tsx',
        source,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX
      );

      let result: any;
      ts.forEachChild(sourceFile, (node) => {
        if (ts.isVariableStatement(node)) {
          const decl = node.declarationList.declarations[0];
          if (decl) {
            result = extractJSXFromComponent(decl);
          }
        }
      });

      expect(result.tag).toBe('ok');
      if (result.tag === 'ok') {
        expect(result.value.tagName).toBe('button');
      }
    });

    it('extracts JSX fragment', () => {
      const source = `const Component = () => <><div>A</div><div>B</div></>;`;
      const sourceFile = ts.createSourceFile(
        'test.tsx',
        source,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX
      );

      let result: any;
      ts.forEachChild(sourceFile, (node) => {
        if (ts.isVariableStatement(node)) {
          const decl = node.declarationList.declarations[0];
          if (decl) {
            result = extractJSXFromComponent(decl);
          }
        }
      });

      expect(result.tag).toBe('ok');
      if (result.tag === 'ok') {
        expect(result.value.tagName).toBe('Fragment');
        expect(result.value.children).toHaveLength(2);
      }
    });

    it('returns error for non-JSX component', () => {
      const source = `const notComponent = () => "not jsx";`;
      const sourceFile = ts.createSourceFile(
        'test.tsx',
        source,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX
      );

      let result: any;
      ts.forEachChild(sourceFile, (node) => {
        if (ts.isVariableStatement(node)) {
          const decl = node.declarationList.declarations[0];
          if (decl) {
            result = extractJSXFromComponent(decl);
          }
        }
      });

      expect(result.tag).toBe('err');
    });
  });

  describe('complex JSX patterns', () => {
    it('parses conditional rendering', () => {
      const source = `<div>{isVisible ? <span>Yes</span> : <span>No</span>}</div>`;
      const sourceFile = ts.createSourceFile(
        'test.tsx',
        source,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX
      );

      let result: any;
      ts.forEachChild(sourceFile, (node) => {
        if (ts.isExpressionStatement(node) && ts.isJsxElement(node.expression)) {
          result = parseJSXElement(node.expression);
        }
      });

      expect(result.tag).toBe('ok');
      if (result.tag === 'ok') {
        expect(result.value.children).toHaveLength(1);
        const child = result.value.children[0];
        expect(child?.kind).toBe('expression');
        if (child?.kind === 'expression') {
          expect(child.expression.kind).toBe('conditional');
        }
      }
    });

    it('parses list rendering with map', () => {
      const source = `<ul>{items.map(item => <li key={item.id}>{item.name}</li>)}</ul>`;
      const sourceFile = ts.createSourceFile(
        'test.tsx',
        source,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX
      );

      let result: any;
      ts.forEachChild(sourceFile, (node) => {
        if (ts.isExpressionStatement(node) && ts.isJsxElement(node.expression)) {
          result = parseJSXElement(node.expression);
        }
      });

      expect(result.tag).toBe('ok');
      if (result.tag === 'ok') {
        expect(result.value.tagName).toBe('ul');
        expect(result.value.children).toHaveLength(1);
        const child = result.value.children[0];
        expect(child?.kind).toBe('expression');
        if (child?.kind === 'expression') {
          expect(child.expression.kind).toBe('call');
        }
      }
    });
  });
});
