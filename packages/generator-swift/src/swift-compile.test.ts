/**
 * Swift Compilation Smoke Tests
 *
 * Generates Swift code from various component types and checks output.
 * Also writes generated code to files for end-to-end compilation testing.
 */

import { describe, it, expect } from 'vitest';
import { generateSwiftUIComponent } from './swift-generator';
import type { Component } from '@alloy/core';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { execSync } from 'node:child_process';

const TEST_OUTPUT_DIR = path.join(process.cwd(), '.test-output', 'swift');

// Ensure output directory exists
if (!fs.existsSync(TEST_OUTPUT_DIR)) {
  fs.mkdirSync(TEST_OUTPUT_DIR, { recursive: true });
}

describe('Swift Code Generation Smoke Tests', () => {
  it('generates valid Swift for simple Button component', () => {
    const component: Component = {
      kind: 'component',
      name: 'SimpleButton',
      props: [
        { name: 'label', type: { kind: 'primitive', name: 'string' }, optional: false },
        {
          name: 'onClick',
          type: {
            kind: 'function',
            params: [],
            returnType: { kind: 'primitive', name: 'void' },
          },
          optional: false,
        },
      ],
      body: {
        hooks: [],
        jsx: {
          kind: 'jsx-element',
          tagName: 'button',
          attributes: [],
          children: [{ kind: 'text', text: 'Click me' }],
          selfClosing: false,
        },
      },
      exportType: 'named',
    };

    const result = generateSwiftUIComponent(component);
    expect(result.tag).toBe('ok');

    if (result.tag === 'ok') {
      const code = result.value;

      // Verify Swift structure
      expect(code).toContain('import SwiftUI');
      expect(code).toContain('struct SimpleButtonProps');
      expect(code).toContain('let label: String');
      expect(code).toContain('let onClick: () -> Void');
      expect(code).toContain('struct SimpleButtonView: View');
      expect(code).toContain('var body: some View');
      expect(code).toContain('Button');

      // Verify no syntax errors (basic checks)
      expect(code).not.toContain('undefined');
      expect(code).not.toContain('null');
      expect(code.match(/{/g)?.length).toBe(code.match(/}/g)?.length); // Balanced braces
    }
  });

  it('generates valid Swift for Card with optional props', () => {
    const component: Component = {
      kind: 'component',
      name: 'Card',
      props: [
        { name: 'title', type: { kind: 'primitive', name: 'string' }, optional: false },
        { name: 'subtitle', type: { kind: 'primitive', name: 'string' }, optional: true },
      ],
      body: {
        hooks: [],
        jsx: {
          kind: 'jsx-element',
          tagName: 'div',
          attributes: [],
          children: [
            {
              kind: 'element',
              element: {
                kind: 'jsx-element',
                tagName: 'span',
                attributes: [],
                children: [{ kind: 'text', text: 'Title' }],
                selfClosing: false,
              },
            },
          ],
          selfClosing: false,
        },
      },
      exportType: 'named',
    };

    const result = generateSwiftUIComponent(component);
    expect(result.tag).toBe('ok');

    if (result.tag === 'ok') {
      const code = result.value;

      expect(code).toContain('struct CardProps');
      expect(code).toContain('let title: String');
      expect(code).toContain('let subtitle: String?'); // Optional
      expect(code).toContain('struct CardView: View');
      expect(code).toContain('VStack'); // div maps to VStack

      // Balanced braces
      expect(code.match(/{/g)?.length).toBe(code.match(/}/g)?.length);
    }
  });

  it('generates valid Swift for component without props', () => {
    const component: Component = {
      kind: 'component',
      name: 'Greeting',
      props: [],
      body: {
        hooks: [],
        jsx: {
          kind: 'jsx-element',
          tagName: 'div',
          attributes: [],
          children: [{ kind: 'text', text: 'Hello, World!' }],
          selfClosing: false,
        },
      },
      exportType: 'named',
    };

    const result = generateSwiftUIComponent(component);
    expect(result.tag).toBe('ok');

    if (result.tag === 'ok') {
      const code = result.value;

      expect(code).toContain('import SwiftUI');
      expect(code).not.toContain('GreetingProps'); // No props struct
      expect(code).toContain('struct GreetingView: View');
      expect(code).toContain('VStack'); // div maps to VStack

      // Balanced braces
      expect(code.match(/{/g)?.length).toBe(code.match(/}/g)?.length);
    }
  });

  it('generates valid Swift for component with array props', () => {
    const component: Component = {
      kind: 'component',
      name: 'UserList',
      props: [
        {
          name: 'users',
          type: {
            kind: 'array',
            elementType: { kind: 'primitive', name: 'string' },
          },
          optional: false,
        },
      ],
      body: {
        hooks: [],
        jsx: {
          kind: 'jsx-element',
          tagName: 'div',
          attributes: [],
          children: [{ kind: 'text', text: 'User list' }],
          selfClosing: false,
        },
      },
      exportType: 'named',
    };

    const result = generateSwiftUIComponent(component);
    expect(result.tag).toBe('ok');

    if (result.tag === 'ok') {
      const code = result.value;

      expect(code).toContain('struct UserListProps');
      expect(code).toContain('let users: [String]'); // Array type
      expect(code).toContain('struct UserListView: View');

      // Balanced braces
      expect(code.match(/{/g)?.length).toBe(code.match(/}/g)?.length);
    }
  });

  it('generates valid Swift for component with function props', () => {
    const component: Component = {
      kind: 'component',
      name: 'Form',
      props: [
        {
          name: 'onSubmit',
          type: {
            kind: 'function',
            params: [{ kind: 'primitive', name: 'string' }],
            returnType: { kind: 'primitive', name: 'void' },
          },
          optional: false,
        },
        {
          name: 'validate',
          type: {
            kind: 'function',
            params: [{ kind: 'primitive', name: 'string' }],
            returnType: { kind: 'primitive', name: 'boolean' },
          },
          optional: true,
        },
      ],
      body: {
        hooks: [],
        jsx: {
          kind: 'jsx-element',
          tagName: 'div',
          attributes: [],
          children: [{ kind: 'text', text: 'Form' }],
          selfClosing: false,
        },
      },
      exportType: 'named',
    };

    const result = generateSwiftUIComponent(component);
    expect(result.tag).toBe('ok');

    if (result.tag === 'ok') {
      const code = result.value;

      expect(code).toContain('struct FormProps');
      expect(code).toContain('let onSubmit: (String) -> Void');
      expect(code).toContain('let validate: ((String) -> Bool)?'); // Optional function with correct parentheses
      expect(code).toContain('struct FormView: View');

      // Balanced braces
      expect(code.match(/{/g)?.length).toBe(code.match(/}/g)?.length);
    }
  });

  it('end-to-end: generates and compiles Swift code with swiftc', () => {
    // Create a complete component
    const component: Component = {
      kind: 'component',
      name: 'TestApp',
      props: [
        { name: 'title', type: { kind: 'primitive', name: 'string' }, optional: false },
        { name: 'count', type: { kind: 'primitive', name: 'number' }, optional: false },
        {
          name: 'onIncrement',
          type: { kind: 'function', params: [], returnType: { kind: 'primitive', name: 'void' } },
          optional: false,
        },
        {
          name: 'formatter',
          type: {
            kind: 'function',
            params: [{ kind: 'primitive', name: 'number' }],
            returnType: { kind: 'primitive', name: 'string' },
          },
          optional: true,
        },
      ],
      body: {
        hooks: [],
        jsx: {
          kind: 'jsx-element',
          tagName: 'div',
          attributes: [],
          children: [{ kind: 'text', text: 'Test App' }],
          selfClosing: false,
        },
      },
      exportType: 'named',
    };

    const result = generateSwiftUIComponent(component);
    expect(result.tag).toBe('ok');

    if (result.tag === 'ok') {
      const code = result.value;
      const outputFile = path.join(TEST_OUTPUT_DIR, 'TestApp.swift');

      // Write generated code to file
      fs.writeFileSync(outputFile, code, 'utf-8');
      expect(fs.existsSync(outputFile)).toBe(true);

      // Try to compile with swiftc if available
      try {
        execSync('which swiftc', { stdio: 'ignore' });

        // Parse only (don't need to link/build full app)
        const swiftcCmd = `swiftc -parse ${outputFile}`;
        execSync(swiftcCmd, { stdio: 'pipe' });

        // If we get here, compilation succeeded
        expect(true).toBe(true);
      } catch (error) {
        // swiftc not available or compilation failed
        if ((error as any).code === 127) {
          // swiftc not found - skip compilation but report
          console.warn('⚠️  swiftc not available - skipping Swift compilation test');
        } else {
          // Compilation error - this is a real failure
          throw new Error(`Swift compilation failed: ${(error as any).message}`);
        }
      }
    }
  });
});
