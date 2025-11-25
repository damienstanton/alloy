// SwiftUI code generation
// Generates SwiftUI View structs from component AST

import type { Component, PropDefinition, JSXElement, Result } from '@alloy/core';
import { ok, err } from '@alloy/core';
import { mapType } from '@alloy/analyzer';

/**
 * Generate Swift property declaration
 */
const generateSwiftProperty = (prop: PropDefinition): Result<string, string> => {
  const typeResult = mapType(prop.type, 'swift');
  if (typeResult.tag === 'err') return typeResult;

  const { typeString, isOptional } = typeResult.value;

  // If prop is optional and type isn't already optional, add ? suffix
  // For function types, wrap in parentheses before adding ?
  let finalType = typeString;
  if (prop.optional && !isOptional) {
    if (prop.type.kind === 'function') {
      finalType = `(${typeString})?`;
    } else {
      finalType = `${typeString}?`;
    }
  }

  return ok(`let ${prop.name}: ${finalType}`);
};

/**
 * Generate Swift Props struct
 */
export const generatePropsStruct = (
  componentName: string,
  props: readonly PropDefinition[]
): Result<string, string> => {
  if (props.length === 0) {
    return ok(''); // No props struct needed
  }

  const propResults = props.map(generateSwiftProperty);
  const errors = propResults.filter((r) => r.tag === 'err');

  if (errors.length > 0) {
    return err(`Props generation failed: ${(errors[0] as any).error}`);
  }

  const propDecls = propResults.map((r) => `  ${(r as any).value}`).join('\n');

  return ok(`struct ${componentName}Props {
${propDecls}
}`);
};

/**
 * Map JSX tag name to SwiftUI view
 */
const mapJSXTagToSwiftUI = (tagName: string): string => {
  switch (tagName.toLowerCase()) {
    case 'div':
    case 'view':
      return 'VStack';
    case 'button':
      return 'Button';
    case 'span':
    case 'text':
    case 'p':
    case 'label':
      return 'Text';
    case 'input':
      return 'TextField';
    case 'img':
    case 'image':
      return 'Image';
    case 'fragment':
      return 'Group'; // React fragments map to SwiftUI Group
    default:
      // Assume it's a custom component
      return tagName;
  }
};

/**
 * Generate SwiftUI view for JSX element (simplified for Phase 1)
 */
const generateSwiftUIView = (element: JSXElement, indent: number = 2): Result<string, string> => {
  const indentStr = ' '.repeat(indent);
  const viewName = mapJSXTagToSwiftUI(element.tagName);

  // Handle empty children
  if (element.children.length === 0) {
    return ok(`${indentStr}${viewName}()`);
  }

  // Handle single text child (common case optimization)
  if (element.children.length === 1 && element.children[0]?.kind === 'text') {
    const text = (element.children[0] as any).text.trim();
    if (text) {
      if (viewName === 'Text') {
        return ok(`${indentStr}Text("${text}")`);
      } else if (viewName === 'Button') {
        return ok(`${indentStr}Button("${text}") { /* action */ }`);
      }
    }
  }

  // Handle multiple children or mixed content
  const childResults: Array<Result<string, string>> = [];

  for (const child of element.children) {
    if (child.kind === 'text') {
      const text = (child as any).text.trim();
      if (text) {
        // Wrap text in Text() view
        childResults.push(ok(`${' '.repeat(indent + 2)}Text("${text}")`));
      }
    } else if (child.kind === 'element') {
      // Recursively generate child elements
      const childResult = generateSwiftUIView((child as any).element, indent + 2);
      childResults.push(childResult);
    } else if (child.kind === 'expression') {
      // Handle expressions - for now, add a placeholder comment
      childResults.push(ok(`${' '.repeat(indent + 2)}// Expression: ${JSON.stringify(child)}`));
    }
  }

  const childErrors = childResults.filter((r) => r.tag === 'err');
  if (childErrors.length > 0) {
    return err(`Child view generation failed: ${(childErrors[0] as any).error}`);
  }

  const childViews = childResults.map((r) => (r as any).value).join('\n');

  // Special handling for Button with children
  if (viewName === 'Button') {
    return ok(`${indentStr}Button(action: { /* action */ }) {\n${childViews}\n${indentStr}}`);
  }

  return ok(`${indentStr}${viewName} {\n${childViews}\n${indentStr}}`);
};

/**
 * Generate SwiftUI View struct
 */
export const generateViewStruct = (component: Component): Result<string, string> => {
  const { name, props, body } = component;

  // Generate props parameter if props exist
  const propsParam = props.length > 0 ? `let props: ${name}Props` : '';
  const propsDecl = propsParam ? `\n  ${propsParam}` : '';

  // Generate body view
  const bodyResult = generateSwiftUIView(body.jsx, 4);
  if (bodyResult.tag === 'err') return bodyResult;

  return ok(`struct ${name}View: View {${propsDecl}
  
  var body: some View {
${bodyResult.value}
  }
}`);
};

/**
 * Generate complete SwiftUI component
 */
export const generateSwiftUIComponent = (component: Component): Result<string, string> => {
  const parts: string[] = [];

  // Generate imports
  parts.push('import SwiftUI');
  parts.push('');

  // Generate Props struct if needed
  if (component.props.length > 0) {
    const propsResult = generatePropsStruct(component.name, component.props);
    if (propsResult.tag === 'err') return propsResult;
    parts.push(propsResult.value);
    parts.push('');
  }

  // Generate View struct
  const viewResult = generateViewStruct(component);
  if (viewResult.tag === 'err') return viewResult;
  parts.push(viewResult.value);

  return ok(parts.join('\n'));
};
