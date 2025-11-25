// End-to-End Integration Tests
// Tests complete pipeline: TSX → Parse → Analyze → Generate

import { describe, it, expect } from 'vitest';

import type { Component } from '@alloy/core';
import { parseComponents } from '@alloy/parser';
import { generateSwiftUIComponent } from '@alloy/generator-swift';
import { generateComposeComponent } from '@alloy/generator-compose';

describe('E2E: Button Component', () => {
  const buttonTSX = `
    import React from 'react';
    
    interface ButtonProps {
      label: string;
      onClick: () => void;
    }
    
    export const Button: React.FC<ButtonProps> = ({ label, onClick }) => (
      <button onClick={onClick}>{label}</button>
    );
  `;

  it('parses Button component', () => {
    const result = parseComponents(buttonTSX);

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      expect(result.value).toHaveLength(1);
      expect(result.value[0]!.name).toBe('Button');
      expect(result.value[0]!.props).toHaveLength(2);
    }
  });

  it('generates SwiftUI code for Button', () => {
    const parseResult = parseComponents(buttonTSX);
    expect(parseResult.tag).toBe('ok');

    if (parseResult.tag === 'ok') {
      const component = parseResult.value[0];
      expect(component).toBeDefined();
      if (!component) return;

      const swiftResult = generateSwiftUIComponent(component as Component);

      expect(swiftResult.tag).toBe('ok');
      if (swiftResult.tag === 'ok') {
        expect(swiftResult.value).toContain('import SwiftUI');
        expect(swiftResult.value).toContain('struct ButtonProps');
        expect(swiftResult.value).toContain('let label: String');
        expect(swiftResult.value).toContain('let onClick: () -> Void');
        expect(swiftResult.value).toContain('struct ButtonView: View');
      }
    }
  });

  it('generates Compose code for Button', () => {
    const parseResult = parseComponents(buttonTSX);
    expect(parseResult.tag).toBe('ok');

    if (parseResult.tag === 'ok') {
      const component = parseResult.value[0];
      expect(component).toBeDefined();
      if (!component) return;

      const composeResult = generateComposeComponent(component as Component);

      expect(composeResult.tag).toBe('ok');
      if (composeResult.tag === 'ok') {
        expect(composeResult.value).toContain('@Composable');
        expect(composeResult.value).toContain('data class ButtonProps');
        expect(composeResult.value).toContain('val label: String');
        expect(composeResult.value).toContain('val onClick: () -> Unit');
        expect(composeResult.value).toContain('fun Button(props: ButtonProps)');
      }
    }
  });
});

describe('E2E: Card Component', () => {
  const cardTSX = `
    interface CardProps {
      title: string;
      content: string;
      imageUrl?: string;
    }
    
    const Card: React.FC<CardProps> = ({ title, content, imageUrl }) => (
      <div>
        {imageUrl && <img src={imageUrl} />}
        <h2>{title}</h2>
        <p>{content}</p>
      </div>
    );
    
    export default Card;
  `;

  it('generates SwiftUI code for Card', () => {
    const parseResult = parseComponents(cardTSX);
    expect(parseResult.tag).toBe('ok');

    if (parseResult.tag === 'ok') {
      const component = parseResult.value[0];
      expect(component).toBeDefined();
      if (!component) return;

      const swiftResult = generateSwiftUIComponent(component as Component);

      expect(swiftResult.tag).toBe('ok');
      if (swiftResult.tag === 'ok') {
        const code = swiftResult.value;
        expect(code).toContain('struct CardProps');
        expect(code).toContain('let title: String');
        expect(code).toContain('let content: String');
        expect(code).toContain('let imageUrl: String?');
        expect(code).toContain('VStack');
      }
    }
  });

  it('generates Compose code for Card', () => {
    const parseResult = parseComponents(cardTSX);
    expect(parseResult.tag).toBe('ok');

    if (parseResult.tag === 'ok') {
      const component = parseResult.value[0];
      expect(component).toBeDefined();
      if (!component) return;

      const composeResult = generateComposeComponent(component as Component);

      expect(composeResult.tag).toBe('ok');
      if (composeResult.tag === 'ok') {
        const code = composeResult.value;
        expect(code).toContain('data class CardProps');
        expect(code).toContain('val title: String');
        expect(code).toContain('val content: String');
        expect(code).toContain('val imageUrl: String?');
        expect(code).toContain('Column');
      }
    }
  });
});

describe('E2E: Greeting Component (no props)', () => {
  const greetingTSX = `
    const Greeting = () => (
      <div>
        <span>Hello, World!</span>
      </div>
    );
    
    export { Greeting };
  `;

  it('generates SwiftUI code without Props struct', () => {
    const parseResult = parseComponents(greetingTSX);
    expect(parseResult.tag).toBe('ok');

    if (parseResult.tag === 'ok') {
      const component = parseResult.value[0];
      expect(component).toBeDefined();
      if (!component) return;

      const swiftResult = generateSwiftUIComponent(component as Component);

      expect(swiftResult.tag).toBe('ok');
      if (swiftResult.tag === 'ok') {
        const code = swiftResult.value;
        expect(code).not.toContain('Props');
        expect(code).toContain('struct GreetingView: View');
        expect(code).toContain('Text("Hello, World!")');
      }
    }
  });

  it('generates Compose code without Props data class', () => {
    const parseResult = parseComponents(greetingTSX);
    expect(parseResult.tag).toBe('ok');

    if (parseResult.tag === 'ok') {
      const component = parseResult.value[0];
      expect(component).toBeDefined();
      if (!component) return;

      const composeResult = generateComposeComponent(component as Component);

      expect(composeResult.tag).toBe('ok');
      if (composeResult.tag === 'ok') {
        const code = composeResult.value;
        expect(code).not.toContain('data class');
        expect(code).toContain('fun Greeting()');
        expect(code).toContain('Text("Hello, World!")');
      }
    }
  });
});

describe('E2E: Complex Props', () => {
  const complexTSX = `
    interface Item {
      id: number;
      name: string;
    }
    
    interface ListProps {
      items: Item[];
      onItemClick: (id: number) => void;
      header?: string;
    }
    
    const List: React.FC<ListProps> = ({ items, onItemClick, header }) => (
      <div>
        {header && <h1>{header}</h1>}
        {items.map(item => (
          <div key={item.id}>{item.name}</div>
        ))}
      </div>
    );
  `;

  it('generates SwiftUI code with complex types', () => {
    const parseResult = parseComponents(complexTSX);
    expect(parseResult.tag).toBe('ok');

    if (parseResult.tag === 'ok') {
      const component = parseResult.value[0];
      expect(component).toBeDefined();
      if (!component) return;

      const swiftResult = generateSwiftUIComponent(component as Component);

      expect(swiftResult.tag).toBe('ok');
      if (swiftResult.tag === 'ok') {
        const code = swiftResult.value;
        expect(code).toContain('struct ListProps');
        expect(code).toContain('let items:');
        expect(code).toContain('let onItemClick:');
        expect(code).toContain('let header: String?');
      }
    }
  });

  it('generates Compose code with complex types', () => {
    const parseResult = parseComponents(complexTSX);
    expect(parseResult.tag).toBe('ok');

    if (parseResult.tag === 'ok') {
      const component = parseResult.value[0];
      expect(component).toBeDefined();
      if (!component) return;

      const composeResult = generateComposeComponent(component as Component);

      expect(composeResult.tag).toBe('ok');
      if (composeResult.tag === 'ok') {
        const code = composeResult.value;
        expect(code).toContain('data class ListProps');
        expect(code).toContain('val items:');
        expect(code).toContain('val onItemClick:');
        expect(code).toContain('val header: String?');
      }
    }
  });
});
