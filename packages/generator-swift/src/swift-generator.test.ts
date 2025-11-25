// Tests for SwiftUI generator

import { describe, it, expect } from 'vitest';
import {
  generatePropsStruct,
  generateViewStruct,
  generateSwiftUIComponent,
} from './swift-generator.js';
import type { Component, PropDefinition } from '@alloy/core';

describe('generatePropsStruct', () => {
  it('generates empty string for no props', () => {
    const result = generatePropsStruct('Button', []);

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      expect(result.value).toBe('');
    }
  });

  it('generates Props struct with string prop', () => {
    const props: PropDefinition[] = [
      {
        name: 'label',
        type: { kind: 'primitive', name: 'string' },
        optional: false,
      },
    ];

    const result = generatePropsStruct('Button', props);

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      expect(result.value).toContain('struct ButtonProps');
      expect(result.value).toContain('let label: String');
    }
  });

  it('generates Props struct with multiple props', () => {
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

    const result = generatePropsStruct('Counter', props);

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      expect(result.value).toContain('let label: String');
      expect(result.value).toContain('let count: Double');
    }
  });

  it('generates Props struct with optional props', () => {
    const props: PropDefinition[] = [
      {
        name: 'title',
        type: { kind: 'primitive', name: 'string' },
        optional: true,
      },
    ];

    const result = generatePropsStruct('Card', props);

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      expect(result.value).toContain('let title: String?');
    }
  });
});

describe('generateViewStruct', () => {
  it('generates View struct with no props', () => {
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

    const result = generateViewStruct(component);

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      expect(result.value).toContain('struct HelloView: View');
      expect(result.value).toContain('var body: some View');
      expect(result.value).toContain('VStack');
    }
  });

  it('generates View struct with props', () => {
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

    const result = generateViewStruct(component);

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      expect(result.value).toContain('struct ButtonView: View');
      expect(result.value).toContain('let props: ButtonProps');
      expect(result.value).toContain('Button');
    }
  });
});

describe('generateSwiftUIComponent', () => {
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

    const result = generateSwiftUIComponent(component);

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      expect(result.value).toContain('import SwiftUI');
      expect(result.value).toContain('struct ButtonProps');
      expect(result.value).toContain('let label: String');
      expect(result.value).toContain('struct ButtonView: View');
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

    const result = generateSwiftUIComponent(component);

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      expect(result.value).toContain('import SwiftUI');
      expect(result.value).not.toContain('Props');
      expect(result.value).toContain('struct GreetingView: View');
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

    const result = generateSwiftUIComponent(component);

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      expect(result.value).toContain('VStack {');
      expect(result.value).toContain('Text("Title")');
      expect(result.value).toContain('Text("Content")');
    }
  });
});

describe('JSX to SwiftUI mapping', () => {
  it('maps div to VStack', () => {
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

    const result = generateSwiftUIComponent(component);

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      expect(result.value).toContain('VStack()');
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

    const result = generateSwiftUIComponent(component);

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      expect(result.value).toContain('Button("Press")');
    }
  });

  it('maps Fragment to Group', () => {
    const component: Component = {
      kind: 'component',
      name: 'Wrapper',
      props: [],
      body: {
        hooks: [],
        jsx: {
          kind: 'jsx-element',
          tagName: 'Fragment',
          attributes: [],
          children: [{ kind: 'text', text: 'Content' }],
          selfClosing: false,
        },
      },
      exportType: 'none',
    };

    const result = generateSwiftUIComponent(component);

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      expect(result.value).toContain('Group');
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

    const result = generateSwiftUIComponent(component);

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      // Should contain VStack (mapped from div)
      expect(result.value).toContain('VStack');
      // Should contain Image (mapped from img)
      expect(result.value).toContain('Image');
      // Should contain nested Text elements for h2 and p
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

    const result = generateSwiftUIComponent(component);

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      // Should wrap all text nodes in Text()
      expect(result.value).toContain('Text("Before")');
      expect(result.value).toContain('Text("Middle")');
      expect(result.value).toContain('Text("After")');
      // Should contain VStack as container
      expect(result.value).toContain('VStack');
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

    const result = generateSwiftUIComponent(component);

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      // Should recursively generate nested VStacks
      const occurrences = (result.value.match(/VStack/g) || []).length;
      expect(occurrences).toBeGreaterThanOrEqual(2); // At least 2 VStacks
      expect(result.value).toContain('Text("Deep")');
    }
  });
});
