// End-to-end snapshot tests for parser
// Tests complete component parsing with all features

import { describe, it, expect } from 'vitest';
import { parseComponents } from './component-detector.js';
import { extractImports } from './import-analyzer.js';

describe('Parser E2E - Complete Components', () => {
  it('parses simple button component', () => {
    const source = `
      import React from 'react';
      
      interface ButtonProps {
        label: string;
        onClick: () => void;
      }
      
      const Button: React.FC<ButtonProps> = ({ label, onClick }) => (
        <button onClick={onClick}>{label}</button>
      );
      
      export default Button;
    `;

    const result = parseComponents(source);

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      expect(result.value).toHaveLength(1);

      const component = result.value?.[0]!;
      expect(component.name).toBe('Button');
      expect(component.exportType).toBe('default');
      expect(component.props).toHaveLength(2);
      expect(component.props?.[0]!.name).toBe('label');
      expect(component.props?.[1]!.name).toBe('onClick');
      expect(component.body?.jsx.tagName).toBe('button');
    }
  });

  it('parses card component with nested elements', () => {
    const source = `
      import React from 'react';
      
      interface CardProps {
        title: string;
        content: string;
        image?: string;
      }
      
      const Card: React.FC<CardProps> = ({ title, content, image }) => (
        <div className="card">
          {image && <img src={image} alt={title} />}
          <h2>{title}</h2>
          <p>{content}</p>
        </div>
      );
      
      export { Card };
    `;

    const result = parseComponents(source);

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      expect(result.value).toHaveLength(1);

      const component = result.value?.[0]!;
      expect(component.name).toBe('Card');
      expect(component.exportType).toBe('named');
      expect(component.props).toHaveLength(3);

      // Check optional prop
      const imageProp = component.props?.find((p) => p.name === 'image');
      expect(imageProp?.optional).toBe(true);

      // Check JSX structure
      expect(component.body?.jsx.tagName).toBe('div');
      expect(component.body?.jsx.children).toHaveLength(3);
    }
  });

  it('parses list component with map', () => {
    const source = `
      import React from 'react';
      
      interface Item {
        id: number;
        name: string;
      }
      
      interface ListProps {
        items: Item[];
      }
      
      const List: React.FC<ListProps> = ({ items }) => (
        <ul>
          {items.map(item => (
            <li key={item.id}>{item.name}</li>
          ))}
        </ul>
      );
    `;

    const result = parseComponents(source);

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      const component = result.value?.[0]!;
      expect(component.name).toBe('List');
      expect(component.props).toHaveLength(1);

      // Check array prop type
      const itemsProp = component.props?.[0]!;
      expect(itemsProp.name).toBe('items');
      expect(itemsProp.type.kind).toBe('array');
    }
  });

  it('parses component with conditional rendering', () => {
    const source = `
      const Toggle = ({ isOn }: { isOn: boolean }) => (
        <div>
          {isOn ? <span>ON</span> : <span>OFF</span>}
        </div>
      );
    `;

    const result = parseComponents(source);

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      const component = result.value?.[0]!;
      expect(component.name).toBe('Toggle');
      expect(component.props).toHaveLength(1);
      expect(component.props?.[0]!.name).toBe('isOn');
      expect(component.props?.[0]!.type.kind).toBe('primitive');
    }
  });

  it('parses component with complex props', () => {
    const source = `
      type Status = 'idle' | 'loading' | 'success' | 'error';
      
      interface ComplexProps {
        status: Status;
        data?: { name: string; age: number };
        onUpdate: (value: string) => void;
        settings: {
          enabled: boolean;
          timeout?: number;
        };
      }
      
      const Complex: React.FC<ComplexProps> = (props) => <div />;
    `;

    const result = parseComponents(source);

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      const component = result.value?.[0]!;
      expect(component.name).toBe('Complex');
      expect(component.props).toHaveLength(4);

      const statusProp = component.props?.find((p) => p.name === 'status');
      // Type alias Status is represented as a reference
      expect(statusProp?.type.kind).toBe('reference');

      const dataProp = component.props?.find((p) => p.name === 'data');
      expect(dataProp?.optional).toBe(true);
      // Optional object type is represented as reference
      expect(dataProp?.type.kind).toBe('reference');
    }
  });
});

describe('Parser E2E - With Imports', () => {
  it('parses component with imports', () => {
    const source = `
      import React from 'react';
      import { useState } from 'react';
      import { Button } from './components/Button';
      import * as Utils from './utils';
      
      const Counter = () => {
        const [count] = useState(0);
        return <div>{count}</div>;
      };
      
      export default Counter;
    `;

    const importsResult = extractImports(source);
    const componentsResult = parseComponents(source);

    expect(importsResult.tag).toBe('ok');
    expect(componentsResult.tag).toBe('ok');

    if (importsResult.tag === 'ok') {
      expect(importsResult.value).toHaveLength(4);
      expect(importsResult.value?.[0]?.source).toBe('react');
      expect(importsResult.value?.[2]?.source).toBe('./components/Button');
    }

    if (componentsResult.tag === 'ok') {
      expect(componentsResult.value).toHaveLength(1);
      expect(componentsResult.value?.[0]?.name).toBe('Counter');
    }
  });
});

describe('Parser E2E - Multiple Components', () => {
  it('parses multiple components in one file', () => {
    const source = `
      const Button = ({ label }: { label: string }) => (
        <button>{label}</button>
      );
      
      const Input = ({ value }: { value: string }) => (
        <input value={value} />
      );
      
      export { Button, Input };
    `;

    const result = parseComponents(source);

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      expect(result.value).toHaveLength(2);
      expect(result.value?.[0]?.name).toBe('Button');
      expect(result.value?.[1]?.name).toBe('Input');

      // Both should be named exports
      expect(result.value?.[0]?.exportType).toBe('named');
      expect(result.value?.[1]?.exportType).toBe('named');
    }
  });
});

describe('Parser E2E - JSX Fragments', () => {
  it('parses component with fragment', () => {
    const source = `
      const Wrapper = ({ children }: { children: React.ReactNode }) => (
        <>
          <header>Header</header>
          {children}
          <footer>Footer</footer>
        </>
      );
    `;

    const result = parseComponents(source);

    expect(result.tag).toBe('ok');
    if (result.tag === 'ok') {
      const component = result.value?.[0]!;
      expect(component.body?.jsx.tagName).toBe('Fragment');
      expect(component.body?.jsx.children).toHaveLength(3);
    }
  });
});
