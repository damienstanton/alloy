import { describe, it, expect } from 'vitest';
import {
  parseComponents,
  isFunctionalComponent,
  isJsxReturningFunction,
  getComponentName,
  getExportType,
} from './component-detector.js';
import ts from 'typescript';

describe('Component Detector', () => {
  describe('isFunctionalComponent', () => {
    it('detects React.FC type annotation', () => {
      const source = `const MyComponent: React.FC = () => <div />;`;
      const sourceFile = ts.createSourceFile(
        'test.tsx',
        source,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX
      );

      let found = false;
      ts.forEachChild(sourceFile, (node) => {
        if (ts.isVariableStatement(node)) {
          node.declarationList.declarations.forEach((decl) => {
            found = isFunctionalComponent(decl);
          });
        }
      });

      expect(found).toBe(true);
    });

    it('detects React.FunctionComponent type annotation', () => {
      const source = `const MyComponent: React.FunctionComponent<Props> = () => <div />;`;
      const sourceFile = ts.createSourceFile(
        'test.tsx',
        source,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX
      );

      let found = false;
      ts.forEachChild(sourceFile, (node) => {
        if (ts.isVariableStatement(node)) {
          node.declarationList.declarations.forEach((decl) => {
            found = isFunctionalComponent(decl);
          });
        }
      });

      expect(found).toBe(true);
    });

    it('returns false for non-component variable', () => {
      const source = `const myVar: string = "hello";`;
      const sourceFile = ts.createSourceFile(
        'test.tsx',
        source,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX
      );

      let found = false;
      ts.forEachChild(sourceFile, (node) => {
        if (ts.isVariableStatement(node)) {
          node.declarationList.declarations.forEach((decl) => {
            found = isFunctionalComponent(decl);
          });
        }
      });

      expect(found).toBe(false);
    });
  });

  describe('isJsxReturningFunction', () => {
    it('detects arrow function with direct JSX return', () => {
      const source = `const MyComponent = () => <div>Hello</div>;`;
      const sourceFile = ts.createSourceFile(
        'test.tsx',
        source,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX
      );

      let isJsx = false;
      ts.forEachChild(sourceFile, (node) => {
        if (ts.isVariableStatement(node)) {
          node.declarationList.declarations.forEach((decl) => {
            if (decl.initializer) {
              isJsx = isJsxReturningFunction(decl.initializer);
            }
          });
        }
      });

      expect(isJsx).toBe(true);
    });

    it('detects arrow function with block and return statement', () => {
      const source = `const MyComponent = () => { return <div>Hello</div>; };`;
      const sourceFile = ts.createSourceFile(
        'test.tsx',
        source,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX
      );

      let isJsx = false;
      ts.forEachChild(sourceFile, (node) => {
        if (ts.isVariableStatement(node)) {
          node.declarationList.declarations.forEach((decl) => {
            if (decl.initializer) {
              isJsx = isJsxReturningFunction(decl.initializer);
            }
          });
        }
      });

      expect(isJsx).toBe(true);
    });

    it('returns false for non-JSX returning function', () => {
      const source = `const myFunc = () => "hello";`;
      const sourceFile = ts.createSourceFile(
        'test.tsx',
        source,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX
      );

      let isJsx = false;
      ts.forEachChild(sourceFile, (node) => {
        if (ts.isVariableStatement(node)) {
          node.declarationList.declarations.forEach((decl) => {
            if (decl.initializer) {
              isJsx = isJsxReturningFunction(decl.initializer);
            }
          });
        }
      });

      expect(isJsx).toBe(false);
    });
  });

  describe('getComponentName', () => {
    it('extracts component name from declaration', () => {
      const source = `const MyComponent: React.FC = () => <div />;`;
      const sourceFile = ts.createSourceFile(
        'test.tsx',
        source,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX
      );

      let name = '';
      ts.forEachChild(sourceFile, (node) => {
        if (ts.isVariableStatement(node)) {
          const decl = node.declarationList.declarations[0];
          if (decl) {
            name = getComponentName(decl);
          }
        }
      });

      expect(name).toBe('MyComponent');
    });
  });

  describe('getExportType', () => {
    it('should detect inline named export', () => {
      const source = `
        export const Button: React.FC = () => <button>Click</button>;
      `;
      const sourceFile = ts.createSourceFile(
        'test.tsx',
        source,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX
      );

      let exportType: 'default' | 'named' | 'none' | undefined;
      ts.forEachChild(sourceFile, (node) => {
        if (ts.isVariableStatement(node)) {
          const decl = node.declarationList.declarations[0];
          if (decl) {
            exportType = getExportType(decl, sourceFile);
          }
        }
      });

      expect(exportType).toBe('named');
    });

    it('should detect export { } syntax', () => {
      const source = `
        const Button: React.FC = () => <button>Click</button>;
        export { Button };
      `;
      const sourceFile = ts.createSourceFile(
        'test.tsx',
        source,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX
      );

      let exportType: 'default' | 'named' | 'none' | undefined;
      ts.forEachChild(sourceFile, (node) => {
        if (ts.isVariableStatement(node)) {
          const decl = node.declarationList.declarations[0];
          if (decl) {
            exportType = getExportType(decl, sourceFile);
          }
        }
      });

      expect(exportType).toBe('named');
    });

    it('should detect export default', () => {
      const source = `
        const Button: React.FC = () => <button>Click</button>;
        export default Button;
      `;
      const sourceFile = ts.createSourceFile(
        'test.tsx',
        source,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX
      );

      let exportType: 'default' | 'named' | 'none' | undefined;
      ts.forEachChild(sourceFile, (node) => {
        if (ts.isVariableStatement(node)) {
          const decl = node.declarationList.declarations[0];
          if (decl) {
            exportType = getExportType(decl, sourceFile);
          }
        }
      });

      expect(exportType).toBe('default');
    });

    it('should return none for non-exported component', () => {
      const source = `
        const Button: React.FC = () => <button>Click</button>;
      `;
      const sourceFile = ts.createSourceFile(
        'test.tsx',
        source,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX
      );

      let exportType: 'default' | 'named' | 'none' | undefined;
      ts.forEachChild(sourceFile, (node) => {
        if (ts.isVariableStatement(node)) {
          const decl = node.declarationList.declarations[0];
          if (decl) {
            exportType = getExportType(decl, sourceFile);
          }
        }
      });

      expect(exportType).toBe('none');
    });
  });

  describe('parseComponents', () => {
    it('parses React.FC component', () => {
      const source = `
        import React from 'react';
        const Button: React.FC = () => <button>Click</button>;
      `;

      const result = parseComponents(source, 'Button.tsx');

      expect(result.tag).toBe('ok');
      if (result.tag === 'ok') {
        expect(result.value).toHaveLength(1);
        expect(result.value[0]?.name).toBe('Button');
        expect(result.value[0]?.kind).toBe('component');
        expect(result.value[0]?.loc?.file).toBe('Button.tsx');
      }
    });

    it('parses arrow function component without explicit type', () => {
      const source = `
        const Card = () => <div className="card">Content</div>;
      `;

      const result = parseComponents(source);

      expect(result.tag).toBe('ok');
      if (result.tag === 'ok') {
        expect(result.value).toHaveLength(1);
        expect(result.value[0]?.name).toBe('Card');
      }
    });

    it('parses multiple components in same file', () => {
      const source = `
        const Header: React.FC = () => <header>Header</header>;
        const Footer = () => <footer>Footer</footer>;
      `;

      const result = parseComponents(source);

      expect(result.tag).toBe('ok');
      if (result.tag === 'ok') {
        expect(result.value).toHaveLength(2);
        expect(result.value[0]?.name).toBe('Header');
        expect(result.value[1]?.name).toBe('Footer');
      }
    });

    it('rejects component with lowercase name', () => {
      const source = `
        const myComponent: React.FC = () => <div />;
      `;

      const result = parseComponents(source);

      expect(result.tag).toBe('err');
      if (result.tag === 'err') {
        expect(result.error).toContain('must start with uppercase');
      }
    });

    it('parses component with generic props', () => {
      const source = `
        interface Props { title: string; }
        const Title: React.FC<Props> = () => <h1>Title</h1>;
      `;

      const result = parseComponents(source);

      expect(result.tag).toBe('ok');
      if (result.tag === 'ok') {
        expect(result.value).toHaveLength(1);
        expect(result.value[0]?.name).toBe('Title');
      }
    });

    it('handles empty file', () => {
      const source = ``;

      const result = parseComponents(source);

      expect(result.tag).toBe('ok');
      if (result.tag === 'ok') {
        expect(result.value).toHaveLength(0);
      }
    });

    it('ignores non-component variables', () => {
      const source = `
        const count = 42;
        const message: string = "Hello";
        const MyComponent = () => <div>Component</div>;
      `;

      const result = parseComponents(source);

      expect(result.tag).toBe('ok');
      if (result.tag === 'ok') {
        expect(result.value).toHaveLength(1);
        expect(result.value[0]?.name).toBe('MyComponent');
      }
    });

    it('includes export type in parsed component', () => {
      const source = `
        export const Button: React.FC = () => <button>Click</button>;
      `;

      const result = parseComponents(source);

      expect(result.tag).toBe('ok');
      if (result.tag === 'ok') {
        expect(result.value).toHaveLength(1);
        expect(result.value[0]?.exportType).toBe('named');
      }
    });

    it('includes default export type', () => {
      const source = `
        const Button: React.FC = () => <button>Click</button>;
        export default Button;
      `;

      const result = parseComponents(source);

      expect(result.tag).toBe('ok');
      if (result.tag === 'ok') {
        expect(result.value).toHaveLength(1);
        expect(result.value[0]?.exportType).toBe('default');
      }
    });

    it('tracks source location correctly', () => {
      const source = `const Button = () => <button />;`;

      const result = parseComponents(source, 'test.tsx');

      expect(result.tag).toBe('ok');
      if (result.tag === 'ok') {
        expect(result.value[0]?.loc).toBeDefined();
        expect(result.value[0]?.loc?.file).toBe('test.tsx');
        expect(result.value[0]?.loc?.line).toBeGreaterThan(0);
        expect(result.value[0]?.loc?.column).toBeGreaterThan(0);
      }
    });

    it('extracts props from interface', () => {
      const source = `
        interface ButtonProps {
          label: string;
          disabled?: boolean;
        }
        const Button: React.FC<ButtonProps> = () => <button />;
      `;

      const result = parseComponents(source);

      expect(result.tag).toBe('ok');
      if (result.tag === 'ok') {
        expect(result.value).toHaveLength(1);
        const component = result.value[0];
        expect(component?.props).toHaveLength(2);
        if (component?.props) {
          expect(component.props[0]?.name).toBe('label');
          expect(component.props[0]?.optional).toBe(false);
          expect(component.props[1]?.name).toBe('disabled');
          expect(component.props[1]?.optional).toBe(true);
        }
      }
    });

    it('extracts props from type alias', () => {
      const source = `
        type CardProps = {
          title: string;
          count: number;
        };
        const Card = (props: CardProps) => <div />;
      `;

      const result = parseComponents(source);

      expect(result.tag).toBe('ok');
      if (result.tag === 'ok') {
        expect(result.value).toHaveLength(1);
        const component = result.value[0];
        expect(component?.props).toHaveLength(2);
        if (component?.props) {
          expect(component.props[0]?.name).toBe('title');
          expect(component.props[1]?.name).toBe('count');
        }
      }
    });

    it('extracts inline props', () => {
      const source = `
        const Alert = ({ message, severity }: { message: string; severity?: string }) => <div />;
      `;

      const result = parseComponents(source);

      expect(result.tag).toBe('ok');
      if (result.tag === 'ok') {
        expect(result.value).toHaveLength(1);
        const component = result.value[0];
        expect(component?.props).toHaveLength(2);
        if (component?.props) {
          expect(component.props[0]?.name).toBe('message');
          expect(component.props[0]?.optional).toBe(false);
          expect(component.props[1]?.name).toBe('severity');
          expect(component.props[1]?.optional).toBe(true);
        }
      }
    });

    it('handles component with no props', () => {
      const source = `
        const Spinner = () => <div>Loading...</div>;
      `;

      const result = parseComponents(source);

      expect(result.tag).toBe('ok');
      if (result.tag === 'ok') {
        expect(result.value).toHaveLength(1);
        expect(result.value[0]?.props).toHaveLength(0);
      }
    });

    it('extracts JSX body from component', () => {
      const source = `
        const Button = () => <button className="btn">Click</button>;
      `;

      const result = parseComponents(source);

      expect(result.tag).toBe('ok');
      if (result.tag === 'ok') {
        expect(result.value).toHaveLength(1);
        const component = result.value[0];
        expect(component?.body).toBeDefined();
        expect(component?.body?.jsx.tagName).toBe('button');
        expect(component?.body?.jsx.children).toHaveLength(1);
      }
    });

    it('extracts JSX with attributes', () => {
      const source = `
        const Input = () => <input type="text" placeholder="Enter name" />;
      `;

      const result = parseComponents(source);

      expect(result.tag).toBe('ok');
      if (result.tag === 'ok') {
        const component = result.value[0];
        expect(component?.body?.jsx.tagName).toBe('input');
        expect(component?.body?.jsx.attributes).toHaveLength(2);
        expect(component?.body?.jsx.attributes[0]?.name).toBe('type');
        expect(component?.body?.jsx.attributes[1]?.name).toBe('placeholder');
      }
    });

    it('extracts nested JSX elements', () => {
      const source = `
        const Card = () => (
          <div className="card">
            <h2>Title</h2>
            <p>Content</p>
          </div>
        );
      `;

      const result = parseComponents(source);

      expect(result.tag).toBe('ok');
      if (result.tag === 'ok') {
        const component = result.value[0];
        expect(component?.body?.jsx.tagName).toBe('div');
        expect(component?.body?.jsx.children).toHaveLength(2);

        const firstChild = component?.body?.jsx.children[0];
        expect(firstChild?.kind).toBe('element');
        if (firstChild?.kind === 'element') {
          expect(firstChild.element.tagName).toBe('h2');
        }
      }
    });

    it('extracts JSX with expressions', () => {
      const source = `
        const Counter = () => <div>{count}</div>;
      `;

      const result = parseComponents(source);

      expect(result.tag).toBe('ok');
      if (result.tag === 'ok') {
        const component = result.value[0];
        expect(component?.body?.jsx.children).toHaveLength(1);
        const child = component?.body?.jsx.children[0];
        expect(child?.kind).toBe('expression');
      }
    });

    it('integrates props and JSX together', () => {
      const source = `
        interface ButtonProps {
          label: string;
          onClick: () => void;
        }
        const Button: React.FC<ButtonProps> = ({ label, onClick }) => (
          <button onClick={onClick}>{label}</button>
        );
      `;

      const result = parseComponents(source);

      expect(result.tag).toBe('ok');
      if (result.tag === 'ok') {
        const component = result.value[0];

        // Check props
        expect(component?.props).toHaveLength(2);
        if (component?.props) {
          expect(component.props[0]?.name).toBe('label');
          expect(component.props[1]?.name).toBe('onClick');
        }

        // Check JSX
        expect(component?.body?.jsx.tagName).toBe('button');
        expect(component?.body?.jsx.attributes).toHaveLength(1);
        expect(component?.body?.jsx.children).toHaveLength(1);
      }
    });
  });
});
