// Tests for Compose generator

import { describe, it, expect } from 'vitest';
import {
  generatePropsDataClass,
  generateComposableFunction,
  generateComposeComponent,
} from './compose-generator.js';
import type { Component, PropDefinition } from '@alloy/core';

describe('generatePropsDataClass', () => {
  it('generates empty string for no props', () => {
    const result = generatePropsDataClass('Button', []);

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      expect(result.value).toBe('');
    }
  });

  it('generates data class with string prop', () => {
    const props: PropDefinition[] = [
      {
        name: 'label',
        type: { kind: 'primitive', name: 'string' },
        optional: false,
      },
    ];

    const result = generatePropsDataClass('Button', props);

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      expect(result.value).toContain('data class ButtonProps');
      expect(result.value).toContain('val label: String');
    }
  });

  it('generates data class with multiple props', () => {
    const props: PropDefinition[] = [
      {
        name: 'label',
        type: { kind: 'primitive', name: 'string' },
        optional: false,
      },
      {
        name: 'count',
        type: { kind: 'primitive', name: 'number' },
        optional: false,
      },
    ];

    const result = generatePropsDataClass('Counter', props);

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      expect(result.value).toContain('val label: String');
      expect(result.value).toContain('val count: Double');
    }
  });

  it('generates data class with optional props', () => {
    const props: PropDefinition[] = [
      {
        name: 'title',
        type: { kind: 'primitive', name: 'string' },
        optional: true,
      },
    ];

    const result = generatePropsDataClass('Card', props);

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      expect(result.value).toContain('val title: String?');
    }
  });
});

describe('generateComposableFunction', () => {
  it('generates @Composable function with no props', () => {
    const component: Component = {
      kind: 'component',
      name: 'Hello',
      props: [],
      body: {
        hooks: [],
        jsx: {
          kind: 'jsx-element',
          tagName: 'div',
          attributes: [],
          children: [
            {
              kind: 'text',
              text: 'Hello World',
            },
          ],
          selfClosing: false,
        },
      },
      exportType: 'default',
    };

    const result = generateComposableFunction(component);

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      expect(result.value).toContain('@Composable');
      expect(result.value).toContain('fun Hello()');
      expect(result.value).toContain('Column');
    }
  });

  it('generates @Composable function with props', () => {
    const component: Component = {
      kind: 'component',
      name: 'Button',
      props: [
        {
          name: 'label',
          type: { kind: 'primitive', name: 'string' },
          optional: false,
        },
      ],
      body: {
        hooks: [],
        jsx: {
          kind: 'jsx-element',
          tagName: 'button',
          attributes: [],
          children: [
            {
              kind: 'text',
              text: 'Click me',
            },
          ],
          selfClosing: false,
        },
      },
      exportType: 'named',
    };

    const result = generateComposableFunction(component);

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      expect(result.value).toContain('@Composable');
      expect(result.value).toContain('fun Button(props: ButtonProps)');
      expect(result.value).toContain('Button(onClick');
    }
  });
});

describe('generateComposeComponent', () => {
  it('generates complete Button component', () => {
    const component: Component = {
      kind: 'component',
      name: 'Button',
      props: [
        {
          name: 'label',
          type: { kind: 'primitive', name: 'string' },
          optional: false,
        },
      ],
      body: {
        hooks: [],
        jsx: {
          kind: 'jsx-element',
          tagName: 'button',
          attributes: [],
          children: [
            {
              kind: 'text',
              text: 'Click',
            },
          ],
          selfClosing: false,
        },
      },
      exportType: 'default',
    };

    const result = generateComposeComponent(component);

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      expect(result.value).toContain('import androidx.compose.runtime.Composable');
      expect(result.value).toContain('data class ButtonProps');
      expect(result.value).toContain('val label: String');
      expect(result.value).toContain('@Composable');
      expect(result.value).toContain('fun Button');
    }
  });

  it('generates Text component without props', () => {
    const component: Component = {
      kind: 'component',
      name: 'Greeting',
      props: [],
      body: {
        hooks: [],
        jsx: {
          kind: 'jsx-element',
          tagName: 'span',
          attributes: [],
          children: [
            {
              kind: 'text',
              text: 'Hello',
            },
          ],
          selfClosing: false,
        },
      },
      exportType: 'named',
    };

    const result = generateComposeComponent(component);

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      expect(result.value).toContain('import androidx.compose.runtime.Composable');
      expect(result.value).not.toContain('data class');
      expect(result.value).toContain('fun Greeting()');
      expect(result.value).toContain('Text("Hello")');
    }
  });

  it('generates component with nested elements', () => {
    const component: Component = {
      kind: 'component',
      name: 'Card',
      props: [],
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
                children: [
                  {
                    kind: 'text',
                    text: 'Title',
                  },
                ],
                selfClosing: false,
              },
            },
            {
              kind: 'element',
              element: {
                kind: 'jsx-element',
                tagName: 'p',
                attributes: [],
                children: [
                  {
                    kind: 'text',
                    text: 'Content',
                  },
                ],
                selfClosing: false,
              },
            },
          ],
          selfClosing: false,
        },
      },
      exportType: 'default',
    };

    const result = generateComposeComponent(component);

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      expect(result.value).toContain('Column {');
      expect(result.value).toContain('Text("Title")');
      expect(result.value).toContain('Text("Content")');
    }
  });
});

describe('JSX to Compose mapping', () => {
  it('maps div to Column', () => {
    const component: Component = {
      kind: 'component',
      name: 'Container',
      props: [],
      body: {
        hooks: [],
        jsx: {
          kind: 'jsx-element',
          tagName: 'div',
          attributes: [],
          children: [],
          selfClosing: false,
        },
      },
      exportType: 'none',
    };

    const result = generateComposeComponent(component);

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      expect(result.value).toContain('Column()');
    }
  });

  it('maps button to Button', () => {
    const component: Component = {
      kind: 'component',
      name: 'ActionButton',
      props: [],
      body: {
        hooks: [],
        jsx: {
          kind: 'jsx-element',
          tagName: 'button',
          attributes: [],
          children: [{ kind: 'text', text: 'Press' }],
          selfClosing: false,
        },
      },
      exportType: 'none',
    };

    const result = generateComposeComponent(component);

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      expect(result.value).toContain('Button(onClick');
      expect(result.value).toContain('Text("Press")');
    }
  });
});

describe('Nested children rendering', () => {
  it('renders Card with nested img, h2, and p elements', () => {
    const component: Component = {
      kind: 'component',
      name: 'Card',
      props: [],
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
                tagName: 'img',
                attributes: [],
                children: [],
                selfClosing: true,
              },
            },
            {
              kind: 'element',
              element: {
                kind: 'jsx-element',
                tagName: 'h2',
                attributes: [],
                children: [{ kind: 'text', text: 'Title' }],
                selfClosing: false,
              },
            },
            {
              kind: 'element',
              element: {
                kind: 'jsx-element',
                tagName: 'p',
                attributes: [],
                children: [{ kind: 'text', text: 'Description' }],
                selfClosing: false,
              },
            },
          ],
          selfClosing: false,
        },
      },
      exportType: 'named',
    };

    const result = generateComposeComponent(component);

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      // Should contain Column (mapped from div)
      expect(result.value).toContain('Column');
      // Should contain Image (mapped from img)
      expect(result.value).toContain('Image');
      // Should contain nested Text composables for h2 and p
      expect(result.value).toContain('Text("Title")');
      expect(result.value).toContain('Text("Description")');
    }
  });

  it('renders mixed text and element children', () => {
    const component: Component = {
      kind: 'component',
      name: 'MixedContent',
      props: [],
      body: {
        hooks: [],
        jsx: {
          kind: 'jsx-element',
          tagName: 'div',
          attributes: [],
          children: [
            { kind: 'text', text: 'Before' },
            {
              kind: 'element',
              element: {
                kind: 'jsx-element',
                tagName: 'span',
                attributes: [],
                children: [{ kind: 'text', text: 'Middle' }],
                selfClosing: false,
              },
            },
            { kind: 'text', text: 'After' },
          ],
          selfClosing: false,
        },
      },
      exportType: 'named',
    };

    const result = generateComposeComponent(component);

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      // Should wrap all text nodes in Text()
      expect(result.value).toContain('Text("Before")');
      expect(result.value).toContain('Text("Middle")');
      expect(result.value).toContain('Text("After")');
      // Should contain Column as container
      expect(result.value).toContain('Column');
    }
  });

  it('renders deeply nested structure', () => {
    const component: Component = {
      kind: 'component',
      name: 'DeepNesting',
      props: [],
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
                tagName: 'div',
                attributes: [],
                children: [
                  {
                    kind: 'element',
                    element: {
                      kind: 'jsx-element',
                      tagName: 'span',
                      attributes: [],
                      children: [{ kind: 'text', text: 'Deep' }],
                      selfClosing: false,
                    },
                  },
                ],
                selfClosing: false,
              },
            },
          ],
          selfClosing: false,
        },
      },
      exportType: 'named',
    };

    const result = generateComposeComponent(component);

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      // Should recursively generate nested Columns
      const occurrences = (result.value.match(/Column/g) || []).length;
      expect(occurrences).toBeGreaterThanOrEqual(2); // At least 2 Columns
      expect(result.value).toContain('Text("Deep")');
    }
  });
});
