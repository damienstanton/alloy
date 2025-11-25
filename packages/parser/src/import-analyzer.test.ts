// Tests for import/export analysis

import { describe, it, expect } from 'vitest';
import {
  parseImportDeclaration,
  extractImports,
  isLocalImport,
  extractComponentImports,
} from './import-analyzer.js';
import ts from 'typescript';

describe('parseImportDeclaration', () => {
  const createImportNode = (source: string): ts.ImportDeclaration => {
    const sourceFile = ts.createSourceFile(
      'test.tsx',
      source,
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX
    );

    let importNode: ts.ImportDeclaration | null = null;
    ts.forEachChild(sourceFile, (node) => {
      if (ts.isImportDeclaration(node)) {
        importNode = node;
      }
    });

    if (!importNode) throw new Error('No import found');
    return importNode;
  };

  it('parses default import', () => {
    const node = createImportNode("import React from 'react';");
    const sourceFile = ts.createSourceFile('test.tsx', '', ts.ScriptTarget.Latest);

    const result = parseImportDeclaration(node, sourceFile);

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      expect(result.value.source).toBe('react');
      expect(result.value.specifiers).toHaveLength(1);
      expect(result.value.specifiers[0]).toEqual({
        kind: 'default',
        local: 'React',
      });
    }
  });

  it('parses named imports', () => {
    const node = createImportNode("import { useState, useEffect } from 'react';");
    const sourceFile = ts.createSourceFile('test.tsx', '', ts.ScriptTarget.Latest);

    const result = parseImportDeclaration(node, sourceFile);

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      expect(result.value.source).toBe('react');
      expect(result.value.specifiers).toHaveLength(2);
      expect(result.value.specifiers[0]).toEqual({
        kind: 'named',
        imported: 'useState',
        local: 'useState',
      });
      expect(result.value.specifiers[1]).toEqual({
        kind: 'named',
        imported: 'useEffect',
        local: 'useEffect',
      });
    }
  });

  it('parses namespace import', () => {
    const node = createImportNode("import * as React from 'react';");
    const sourceFile = ts.createSourceFile('test.tsx', '', ts.ScriptTarget.Latest);

    const result = parseImportDeclaration(node, sourceFile);

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      expect(result.value.source).toBe('react');
      expect(result.value.specifiers).toHaveLength(1);
      expect(result.value.specifiers[0]).toEqual({
        kind: 'namespace',
        local: 'React',
      });
    }
  });

  it('parses renamed imports', () => {
    const node = createImportNode("import { Component as Comp } from 'react';");
    const sourceFile = ts.createSourceFile('test.tsx', '', ts.ScriptTarget.Latest);

    const result = parseImportDeclaration(node, sourceFile);

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      expect(result.value.specifiers).toHaveLength(1);
      expect(result.value.specifiers[0]).toEqual({
        kind: 'named',
        imported: 'Component',
        local: 'Comp',
      });
    }
  });

  it('parses mixed default and named imports', () => {
    const node = createImportNode("import React, { useState } from 'react';");
    const sourceFile = ts.createSourceFile('test.tsx', '', ts.ScriptTarget.Latest);

    const result = parseImportDeclaration(node, sourceFile);

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      expect(result.value.specifiers).toHaveLength(2);
      expect(result.value.specifiers[0]).toEqual({
        kind: 'default',
        local: 'React',
      });
      expect(result.value.specifiers[1]).toEqual({
        kind: 'named',
        imported: 'useState',
        local: 'useState',
      });
    }
  });

  it('parses side-effect import', () => {
    const node = createImportNode("import './styles.css';");
    const sourceFile = ts.createSourceFile('test.tsx', '', ts.ScriptTarget.Latest);

    const result = parseImportDeclaration(node, sourceFile);

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      expect(result.value.source).toBe('./styles.css');
      expect(result.value.specifiers).toHaveLength(0);
    }
  });
});

describe('extractImports', () => {
  it('extracts multiple imports', () => {
    const source = `
      import React from 'react';
      import { Button } from './components/Button';
      import * as Utils from './utils';
    `;

    const result = extractImports(source);

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      expect(result.value).toHaveLength(3);
      expect(result.value[0]?.source).toBe('react');
      expect(result.value[1]?.source).toBe('./components/Button');
      expect(result.value[2]?.source).toBe('./utils');
    }
  });

  it('extracts imports from component file', () => {
    const source = `
      import React from 'react';
      import { useState } from 'react';
      
      const Counter = () => {
        const [count, setCount] = useState(0);
        return <div>{count}</div>;
      };
      
      export default Counter;
    `;

    const result = extractImports(source);

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      expect(result.value).toHaveLength(2);
    }
  });

  it('handles empty file', () => {
    const result = extractImports('');

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      expect(result.value).toHaveLength(0);
    }
  });

  it('handles file with no imports', () => {
    const source = `
      const Counter = () => <div>Hello</div>;
      export default Counter;
    `;

    const result = extractImports(source);

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      expect(result.value).toHaveLength(0);
    }
  });
});

describe('isLocalImport', () => {
  it('identifies relative imports', () => {
    expect(isLocalImport('./Button')).toBe(true);
    expect(isLocalImport('../components/Button')).toBe(true);
    expect(isLocalImport('../../utils')).toBe(true);
  });

  it('identifies absolute imports', () => {
    expect(isLocalImport('/components/Button')).toBe(true);
  });

  it('identifies npm package imports', () => {
    expect(isLocalImport('react')).toBe(false);
    expect(isLocalImport('react-dom')).toBe(false);
    expect(isLocalImport('@types/react')).toBe(false);
  });
});

describe('extractComponentImports', () => {
  it('extracts component names from local imports', () => {
    const imports = [
      {
        kind: 'import' as const,
        source: './components/Button',
        specifiers: [{ kind: 'default' as const, local: 'Button' }],
      },
      {
        kind: 'import' as const,
        source: './components/Input',
        specifiers: [{ kind: 'named' as const, imported: 'Input', local: 'Input' }],
      },
    ];

    const components = extractComponentImports(imports);

    expect(components).toEqual(['Button', 'Input']);
  });

  it('excludes non-component imports', () => {
    const imports = [
      {
        kind: 'import' as const,
        source: './utils',
        specifiers: [{ kind: 'named' as const, imported: 'formatDate', local: 'formatDate' }],
      },
      {
        kind: 'import' as const,
        source: './components/Button',
        specifiers: [{ kind: 'default' as const, local: 'Button' }],
      },
    ];

    const components = extractComponentImports(imports);

    expect(components).toEqual(['Button']);
  });

  it('excludes npm package imports', () => {
    const imports = [
      {
        kind: 'import' as const,
        source: 'react',
        specifiers: [{ kind: 'default' as const, local: 'React' }],
      },
      {
        kind: 'import' as const,
        source: './Button',
        specifiers: [{ kind: 'default' as const, local: 'Button' }],
      },
    ];

    const components = extractComponentImports(imports);

    expect(components).toEqual(['Button']);
  });

  it('handles mixed imports', () => {
    const imports = [
      {
        kind: 'import' as const,
        source: './components',
        specifiers: [
          { kind: 'named' as const, imported: 'Button', local: 'Button' },
          { kind: 'named' as const, imported: 'formatDate', local: 'formatDate' },
          { kind: 'named' as const, imported: 'Input', local: 'Input' },
        ],
      },
    ];

    const components = extractComponentImports(imports);

    expect(components).toEqual(['Button', 'Input']);
  });
});
