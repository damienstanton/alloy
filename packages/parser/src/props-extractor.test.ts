import { describe, it, expect } from 'vitest';
import {
  extractPropsTypeRef,
  extractPropsFromParams,
  findTypeDeclaration,
  parseInterfaceProps,
  parseTypeAliasProps,
  parseInlineProps,
  extractComponentProps,
  convertTSType,
} from './props-extractor.js';
import ts from 'typescript';

describe('Props Extractor', () => {
  describe('convertTSType', () => {
    it('converts string primitive', () => {
      const source = `const x: string = "hello";`;
      const sourceFile = ts.createSourceFile('test.ts', source, ts.ScriptTarget.Latest, true);

      let tsType: any;
      ts.forEachChild(sourceFile, (node) => {
        if (ts.isVariableStatement(node)) {
          const decl = node.declarationList.declarations[0];
          if (decl?.type) {
            tsType = convertTSType(decl.type);
          }
        }
      });

      expect(tsType).toEqual({ kind: 'primitive', name: 'string' });
    });

    it('converts number primitive', () => {
      const source = `const x: number = 42;`;
      const sourceFile = ts.createSourceFile('test.ts', source, ts.ScriptTarget.Latest, true);

      let tsType: any;
      ts.forEachChild(sourceFile, (node) => {
        if (ts.isVariableStatement(node)) {
          const decl = node.declarationList.declarations[0];
          if (decl?.type) {
            tsType = convertTSType(decl.type);
          }
        }
      });

      expect(tsType).toEqual({ kind: 'primitive', name: 'number' });
    });

    it('converts boolean primitive', () => {
      const source = `const x: boolean = true;`;
      const sourceFile = ts.createSourceFile('test.ts', source, ts.ScriptTarget.Latest, true);

      let tsType: any;
      ts.forEachChild(sourceFile, (node) => {
        if (ts.isVariableStatement(node)) {
          const decl = node.declarationList.declarations[0];
          if (decl?.type) {
            tsType = convertTSType(decl.type);
          }
        }
      });

      expect(tsType).toEqual({ kind: 'primitive', name: 'boolean' });
    });

    it('converts array type', () => {
      const source = `const x: string[] = [];`;
      const sourceFile = ts.createSourceFile('test.ts', source, ts.ScriptTarget.Latest, true);

      let tsType: any;
      ts.forEachChild(sourceFile, (node) => {
        if (ts.isVariableStatement(node)) {
          const decl = node.declarationList.declarations[0];
          if (decl?.type) {
            tsType = convertTSType(decl.type);
          }
        }
      });

      expect(tsType).toEqual({
        kind: 'array',
        elementType: { kind: 'primitive', name: 'string' },
      });
    });

    it('converts union type', () => {
      const source = `const x: string | number = "";`;
      const sourceFile = ts.createSourceFile('test.ts', source, ts.ScriptTarget.Latest, true);

      let tsType: any;
      ts.forEachChild(sourceFile, (node) => {
        if (ts.isVariableStatement(node)) {
          const decl = node.declarationList.declarations[0];
          if (decl?.type) {
            tsType = convertTSType(decl.type);
          }
        }
      });

      expect(tsType).toEqual({
        kind: 'union',
        types: [
          { kind: 'primitive', name: 'string' },
          { kind: 'primitive', name: 'number' },
        ],
      });
    });

    it('converts type reference', () => {
      const source = `const x: CustomType = null as any;`;
      const sourceFile = ts.createSourceFile('test.ts', source, ts.ScriptTarget.Latest, true);

      let tsType: any;
      ts.forEachChild(sourceFile, (node) => {
        if (ts.isVariableStatement(node)) {
          const decl = node.declarationList.declarations[0];
          if (decl?.type) {
            tsType = convertTSType(decl.type);
          }
        }
      });

      expect(tsType).toEqual({ kind: 'reference', name: 'CustomType' });
    });
  });

  describe('extractPropsTypeRef', () => {
    it('extracts props type from React.FC generic', () => {
      const source = `const Button: React.FC<ButtonProps> = () => <button />;`;
      const sourceFile = ts.createSourceFile(
        'test.tsx',
        source,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX
      );

      let propsType: string | undefined;
      ts.forEachChild(sourceFile, (node) => {
        if (ts.isVariableStatement(node)) {
          const decl = node.declarationList.declarations[0];
          if (decl) {
            propsType = extractPropsTypeRef(decl);
          }
        }
      });

      expect(propsType).toBe('ButtonProps');
    });

    it('extracts props type from React.FunctionComponent generic', () => {
      const source = `const Button: React.FunctionComponent<ButtonProps> = () => <button />;`;
      const sourceFile = ts.createSourceFile(
        'test.tsx',
        source,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX
      );

      let propsType: string | undefined;
      ts.forEachChild(sourceFile, (node) => {
        if (ts.isVariableStatement(node)) {
          const decl = node.declarationList.declarations[0];
          if (decl) {
            propsType = extractPropsTypeRef(decl);
          }
        }
      });

      expect(propsType).toBe('ButtonProps');
    });

    it('returns undefined for non-generic React.FC', () => {
      const source = `const Button: React.FC = () => <button />;`;
      const sourceFile = ts.createSourceFile(
        'test.tsx',
        source,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX
      );

      let propsType: string | undefined;
      ts.forEachChild(sourceFile, (node) => {
        if (ts.isVariableStatement(node)) {
          const decl = node.declarationList.declarations[0];
          if (decl) {
            propsType = extractPropsTypeRef(decl);
          }
        }
      });

      expect(propsType).toBeUndefined();
    });
  });

  describe('extractPropsFromParams', () => {
    it('extracts props type from arrow function parameter', () => {
      const source = `const Button = (props: ButtonProps) => <button />;`;
      const sourceFile = ts.createSourceFile(
        'test.tsx',
        source,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX
      );

      let propsType: string | undefined;
      ts.forEachChild(sourceFile, (node) => {
        if (ts.isVariableStatement(node)) {
          const decl = node.declarationList.declarations[0];
          if (decl) {
            propsType = extractPropsFromParams(decl);
          }
        }
      });

      expect(propsType).toBe('ButtonProps');
    });

    it('detects inline object type', () => {
      const source = `const Button = (props: { label: string }) => <button />;`;
      const sourceFile = ts.createSourceFile(
        'test.tsx',
        source,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX
      );

      let propsType: string | undefined;
      ts.forEachChild(sourceFile, (node) => {
        if (ts.isVariableStatement(node)) {
          const decl = node.declarationList.declarations[0];
          if (decl) {
            propsType = extractPropsFromParams(decl);
          }
        }
      });

      expect(propsType).toBe('__inline__');
    });

    it('returns undefined for no parameters', () => {
      const source = `const Button = () => <button />;`;
      const sourceFile = ts.createSourceFile(
        'test.tsx',
        source,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX
      );

      let propsType: string | undefined;
      ts.forEachChild(sourceFile, (node) => {
        if (ts.isVariableStatement(node)) {
          const decl = node.declarationList.declarations[0];
          if (decl) {
            propsType = extractPropsFromParams(decl);
          }
        }
      });

      expect(propsType).toBeUndefined();
    });
  });

  describe('findTypeDeclaration', () => {
    it('finds interface declaration', () => {
      const source = `
        interface ButtonProps {
          label: string;
        }
        const Button: React.FC<ButtonProps> = () => <button />;
      `;
      const sourceFile = ts.createSourceFile(
        'test.tsx',
        source,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX
      );

      const typeDecl = findTypeDeclaration(sourceFile, 'ButtonProps');

      expect(typeDecl).toBeDefined();
      expect(ts.isInterfaceDeclaration(typeDecl!)).toBe(true);
    });

    it('finds type alias declaration', () => {
      const source = `
        type ButtonProps = {
          label: string;
        };
        const Button: React.FC<ButtonProps> = () => <button />;
      `;
      const sourceFile = ts.createSourceFile(
        'test.tsx',
        source,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX
      );

      const typeDecl = findTypeDeclaration(sourceFile, 'ButtonProps');

      expect(typeDecl).toBeDefined();
      expect(ts.isTypeAliasDeclaration(typeDecl!)).toBe(true);
    });

    it('returns undefined for non-existent type', () => {
      const source = `const Button: React.FC = () => <button />;`;
      const sourceFile = ts.createSourceFile(
        'test.tsx',
        source,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX
      );

      const typeDecl = findTypeDeclaration(sourceFile, 'ButtonProps');

      expect(typeDecl).toBeUndefined();
    });
  });

  describe('parseInterfaceProps', () => {
    it('parses interface properties', () => {
      const source = `
        interface ButtonProps {
          label: string;
          onClick: () => void;
          disabled?: boolean;
        }
      `;
      const sourceFile = ts.createSourceFile(
        'test.tsx',
        source,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX
      );

      let result: any;
      ts.forEachChild(sourceFile, (node) => {
        if (ts.isInterfaceDeclaration(node)) {
          result = parseInterfaceProps(node);
        }
      });

      expect(result.tag).toBe('ok');
      if (result.tag === 'ok') {
        expect(result.value).toHaveLength(3);
        expect(result.value[0]).toMatchObject({
          name: 'label',
          optional: false,
        });
        expect(result.value[0].type.kind).toBe('primitive');
        expect(result.value[2]).toMatchObject({
          name: 'disabled',
          optional: true,
        });
      }
    });
  });

  describe('parseTypeAliasProps', () => {
    it('parses type alias properties', () => {
      const source = `
        type ButtonProps = {
          label: string;
          count: number;
        };
      `;
      const sourceFile = ts.createSourceFile(
        'test.tsx',
        source,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX
      );

      let result: any;
      ts.forEachChild(sourceFile, (node) => {
        if (ts.isTypeAliasDeclaration(node)) {
          result = parseTypeAliasProps(node);
        }
      });

      expect(result.tag).toBe('ok');
      if (result.tag === 'ok') {
        expect(result.value).toHaveLength(2);
        expect(result.value[0].name).toBe('label');
        expect(result.value[1].name).toBe('count');
      }
    });

    it('returns error for non-object type alias', () => {
      const source = `type ButtonProps = string;`;
      const sourceFile = ts.createSourceFile(
        'test.tsx',
        source,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX
      );

      let result: any;
      ts.forEachChild(sourceFile, (node) => {
        if (ts.isTypeAliasDeclaration(node)) {
          result = parseTypeAliasProps(node);
        }
      });

      expect(result.tag).toBe('err');
      if (result.tag === 'err') {
        expect(result.error).toContain('does not resolve to object type');
      }
    });
  });

  describe('parseInlineProps', () => {
    it('parses inline object type from parameter', () => {
      const source = `const Button = (props: { label: string; disabled?: boolean }) => <button />;`;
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
            result = parseInlineProps(decl);
          }
        }
      });

      expect(result.tag).toBe('ok');
      if (result.tag === 'ok') {
        expect(result.value).toHaveLength(2);
        expect(result.value[0]).toMatchObject({
          name: 'label',
          optional: false,
        });
        expect(result.value[1]).toMatchObject({
          name: 'disabled',
          optional: true,
        });
      }
    });
  });

  describe('extractComponentProps', () => {
    it('extracts props from React.FC with interface', () => {
      const source = `
        interface ButtonProps {
          label: string;
          onClick: () => void;
        }
        const Button: React.FC<ButtonProps> = () => <button />;
      `;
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
            result = extractComponentProps(decl, sourceFile);
          }
        }
      });

      expect(result.tag).toBe('ok');
      if (result.tag === 'ok') {
        expect(result.value).toHaveLength(2);
        expect(result.value[0].name).toBe('label');
        expect(result.value[1].name).toBe('onClick');
      }
    });

    it('extracts props from arrow function parameter with type', () => {
      const source = `
        type CardProps = {
          title: string;
        };
        const Card = (props: CardProps) => <div />;
      `;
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
          if (decl?.name.getText() === 'Card') {
            result = extractComponentProps(decl, sourceFile);
          }
        }
      });

      expect(result.tag).toBe('ok');
      if (result.tag === 'ok') {
        expect(result.value).toHaveLength(1);
        expect(result.value[0].name).toBe('title');
      }
    });

    it('extracts inline props', () => {
      const source = `const Button = ({ label }: { label: string }) => <button>{label}</button>;`;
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
            result = extractComponentProps(decl, sourceFile);
          }
        }
      });

      expect(result.tag).toBe('ok');
      if (result.tag === 'ok') {
        expect(result.value).toHaveLength(1);
        expect(result.value[0].name).toBe('label');
      }
    });

    it('returns empty array for component with no props', () => {
      const source = `const Button = () => <button />;`;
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
            result = extractComponentProps(decl, sourceFile);
          }
        }
      });

      expect(result.tag).toBe('ok');
      if (result.tag === 'ok') {
        expect(result.value).toHaveLength(0);
      }
    });

    it('returns error for missing props type', () => {
      const source = `const Button: React.FC<MissingProps> = () => <button />;`;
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
            result = extractComponentProps(decl, sourceFile);
          }
        }
      });

      expect(result.tag).toBe('err');
      if (result.tag === 'err') {
        expect(result.error).toContain('not found');
      }
    });
  });
});
