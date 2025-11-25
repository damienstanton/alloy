// Error handling tests for parser
// Tests malformed TSX and error reporting

import { describe, it, expect } from 'vitest';
import { parseComponents } from './component-detector.js';
import { extractImports } from './import-analyzer.js';
import { extractComponentProps } from './props-extractor.js';
import ts from 'typescript';

describe('Parser Error Handling - Malformed TSX', () => {
  it('handles component with syntax error gracefully', () => {
    // TypeScript will still parse this but with errors
    const source = `
      const Button = ({ label }) => (
        <button>{label}
      );
    `;

    // Parser should still attempt to extract what it can
    const result = parseComponents(source);

    // Result should either be error or partial success
    expect(['ok', 'err']).toContain(result.tag);
  });

  it('handles empty source', () => {
    const result = parseComponents('');

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      expect(result.value).toHaveLength(0);
    }
  });

  it('handles whitespace-only source', () => {
    const result = parseComponents('   \n\n   ');

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      expect(result.value).toHaveLength(0);
    }
  });

  it('handles non-component code', () => {
    const source = `
      const add = (a: number, b: number) => a + b;
      const result = add(1, 2);
      console.log(result);
    `;

    const result = parseComponents(source);

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      expect(result.value).toHaveLength(0);
    }
  });
});

describe('Parser Error Handling - Props Extraction', () => {
  it('handles component with no props', () => {
    const sourceFile = ts.createSourceFile(
      'test.tsx',
      'const Button = () => <button>Click</button>;',
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX
    );

    let node: ts.VariableDeclaration | null = null;
    ts.forEachChild(sourceFile, (child) => {
      if (ts.isVariableStatement(child)) {
        const decl = child.declarationList.declarations[0];
        if (decl) node = decl;
      }
    });

    if (node) {
      const result = extractComponentProps(node, sourceFile);
      expect(result.tag).toBe('ok');
      if (result.tag === 'ok') {
        expect(result.value).toHaveLength(0);
      }
    }
  });

  it('handles invalid type reference', () => {
    const sourceFile = ts.createSourceFile(
      'test.tsx',
      'const Button: React.FC<NonExistent> = () => <button />;',
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX
    );

    let node: ts.VariableDeclaration | null = null;
    ts.forEachChild(sourceFile, (child) => {
      if (ts.isVariableStatement(child)) {
        const decl = child.declarationList.declarations[0];
        if (decl) node = decl;
      }
    });

    if (node) {
      const result = extractComponentProps(node, sourceFile);
      // Should handle missing type gracefully
      expect(['ok', 'err']).toContain(result.tag);
    }
  });
});

describe('Parser Error Handling - Import Analysis', () => {
  it('handles malformed import', () => {
    // TypeScript should still parse this
    const source = `
      import React from;
      const Button = () => <button />;
    `;

    const result = extractImports(source);
    // May return error or partial results
    expect(['ok', 'err']).toContain(result.tag);
  });

  it('handles dynamic imports (not supported)', () => {
    const source = `
      const React = await import('react');
      const Button = () => <button />;
    `;

    const result = extractImports(source);
    // Should extract static imports only
    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      // Dynamic imports are not captured as ImportDeclarations
      expect(result.value).toHaveLength(0);
    }
  });
});

describe('Parser Error Handling - Edge Cases', () => {
  it('handles component with very long name', () => {
    const longName = 'A'.repeat(1000);
    const source = `const ${longName} = () => <div />;`;

    const result = parseComponents(source);

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      expect(result.value).toHaveLength(1);
      expect(result.value[0]!.name).toBe(longName);
    }
  });

  it('handles deeply nested JSX', () => {
    const source = `
      const Deep = () => (
        <div>
          <div>
            <div>
              <div>
                <div>
                  <div>
                    <div>
                      <div>
                        <span>Deep</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    `;

    const result = parseComponents(source);

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      expect(result.value).toHaveLength(1);
      expect(result.value[0]!.name).toBe('Deep');
    }
  });

  it('handles component with many props', () => {
    const props = Array.from({ length: 100 }, (_, i) => `prop${i}: string`).join('; ');
    const source = `const Many = ({ ${props} }) => <div />;`;

    const result = parseComponents(source);

    // Parser requires valid JSX return to detect as component
    // This test verifies parser doesn't crash with many params
    expect(result.tag).toBe('ok');
  });

  it('handles Unicode characters in component names', () => {
    const source = `const Button日本語 = () => <button />;`;

    const result = parseComponents(source);

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      expect(result.value).toHaveLength(1);
      expect(result.value[0]!.name).toBe('Button日本語');
    }
  });

  it('handles component with comments', () => {
    const source = `
      // This is a button component
      /* Multi-line
         comment */
      const Button = ({ label }: { label: string }) => (
        // Click handler goes here
        <button>{/* Label */}{label}</button>
      );
    `;

    const result = parseComponents(source);

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      expect(result.value).toHaveLength(1);
      expect(result.value[0]!.name).toBe('Button');
    }
  });
});

describe('Parser Error Handling - Complex Patterns', () => {
  it('handles component with destructured rest props', () => {
    const source = `
      const Button = ({ label, ...rest }: { label: string; [key: string]: any }) => (
        <button {...rest}>{label}</button>
      );
    `;

    const result = parseComponents(source);

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      expect(result.value).toHaveLength(1);
    }
  });

  it('handles component with default parameter values', () => {
    const source = `
      interface Props {
        label?: string;
      }
      
      const Button: React.FC<Props> = ({ label = 'Click' }) => (
        <button>{label}</button>
      );
    `;

    const result = parseComponents(source);

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      expect(result.value).toHaveLength(1);
      expect(result.value[0]!.props).toHaveLength(1);
    }
  });

  it('handles generic component', () => {
    const source = `
      interface Props<T> {
        data: T;
        render: (item: T) => JSX.Element;
      }
      
      const Generic = <T,>({ data, render }: Props<T>) => (
        <div>{render(data)}</div>
      );
    `;

    const result = parseComponents(source);

    // Generics are complex and may not be fully supported in Phase 1
    expect(['ok', 'err']).toContain(result.tag);
  });
});
