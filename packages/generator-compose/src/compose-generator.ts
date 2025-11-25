// Jetpack Compose code generation
// Generates Compose composable functions from component AST

import type { Component, PropDefinition, JSXElement, Result } from '@alloy/core';
import { ok, err } from '@alloy/core';
import { mapType } from '@alloy/analyzer';

/**
 * Generate Kotlin property declaration for data class
 */
const generateKotlinProperty = (prop: PropDefinition): Result<string, string> => {
  const typeResult = mapType(prop.type, 'kotlin');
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

  return ok(`val ${prop.name}: ${finalType}`);
};

/**
 * Generate Kotlin data class for Props
 */
export const generatePropsDataClass = (
  componentName: string,
  props: readonly PropDefinition[]
): Result<string, string> => {
  if (props.length === 0) {
    return ok(''); // No props data class needed
  }

  const propResults = props.map(generateKotlinProperty);
  const errors = propResults.filter((r) => r.tag === 'err');

  if (errors.length > 0) {
    return err(`Props generation failed: ${(errors[0] as any).error}`);
  }

  const propDecls = propResults.map((r) => `  ${(r as any).value}`).join(',\n');

  return ok(`data class ${componentName}Props(
${propDecls}
)`);
};

/**
 * Map JSX tag name to Compose component
 */
const mapJSXTagToCompose = (tagName: string): string => {
  switch (tagName.toLowerCase()) {
    case 'div':
    case 'view':
      return 'Column';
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
      return ''; // Fragments don't need a wrapper in Compose
    default:
      // Assume it's a custom component
      return tagName;
  }
};

/**
 * Generate Compose UI for JSX element (simplified for Phase 1)
 */
const generateComposeUI = (element: JSXElement, indent: number = 2): Result<string, string> => {
  const indentStr = ' '.repeat(indent);
  const componentName = mapJSXTagToCompose(element.tagName);

  // Handle fragments (no wrapper)
  if (componentName === '') {
    const childResults = element.children
      .filter((c) => c.kind === 'element')
      .map((c) => generateComposeUI((c as any).element, indent));

    const childErrors = childResults.filter((r) => r.tag === 'err');
    if (childErrors.length > 0) {
      return err(`Child component generation failed: ${(childErrors[0] as any).error}`);
    }

    return ok(childResults.map((r) => (r as any).value).join('\n'));
  }

  // Handle empty children
  if (element.children.length === 0) {
    return ok(`${indentStr}${componentName}()`);
  }

  // Handle single text child (common case optimization)
  if (element.children.length === 1 && element.children[0]?.kind === 'text') {
    const text = (element.children[0] as any).text.trim();
    if (text) {
      if (componentName === 'Text') {
        return ok(`${indentStr}Text("${text}")`);
      } else if (componentName === 'Button') {
        return ok(`${indentStr}Button(onClick = { /* action */ }) { Text("${text}") }`);
      }
    }
  }

  // Handle multiple children or mixed content
  const childResults: Array<Result<string, string>> = [];

  for (const child of element.children) {
    if (child.kind === 'text') {
      const text = (child as any).text.trim();
      if (text) {
        // Wrap text in Text() composable
        childResults.push(ok(`${' '.repeat(indent + 2)}Text("${text}")`));
      }
    } else if (child.kind === 'element') {
      // Recursively generate child elements
      const childResult = generateComposeUI((child as any).element, indent + 2);
      childResults.push(childResult);
    } else if (child.kind === 'expression') {
      // Handle expressions - for now, add a placeholder comment
      childResults.push(ok(`${' '.repeat(indent + 2)}// Expression: ${JSON.stringify(child)}`));
    }
  }

  const childErrors = childResults.filter((r) => r.tag === 'err');
  if (childErrors.length > 0) {
    return err(`Child component generation failed: ${(childErrors[0] as any).error}`);
  }

  const childComponents = childResults.map((r) => (r as any).value).join('\n');

  // Special handling for Button with children
  if (componentName === 'Button') {
    return ok(
      `${indentStr}Button(onClick = { /* action */ }) {\n${childComponents}\n${indentStr}}`
    );
  }

  return ok(`${indentStr}${componentName} {\n${childComponents}\n${indentStr}}`);
};

/**
 * Generate @Composable function
 */
export const generateComposableFunction = (component: Component): Result<string, string> => {
  const { name, props, body } = component;

  // Generate props parameter if props exist
  const propsParam = props.length > 0 ? `props: ${name}Props` : '';

  // Generate body component
  const bodyResult = generateComposeUI(body.jsx, 2);
  if (bodyResult.tag === 'err') return bodyResult;

  return ok(`@Composable
fun ${name}(${propsParam}) {
${bodyResult.value}
}`);
};

/**
 * Generate complete Compose component
 */
export const generateComposeComponent = (component: Component): Result<string, string> => {
  const parts: string[] = [];

  // Generate imports
  parts.push('import androidx.compose.runtime.Composable');
  parts.push('import androidx.compose.material3.*');
  parts.push('import androidx.compose.foundation.layout.*');
  parts.push('');

  // Generate Props data class if needed
  if (component.props.length > 0) {
    const propsResult = generatePropsDataClass(component.name, component.props);
    if (propsResult.tag === 'err') return propsResult;
    parts.push(propsResult.value);
    parts.push('');
  }

  // Generate @Composable function
  const composableResult = generateComposableFunction(component);
  if (composableResult.tag === 'err') return composableResult;
  parts.push(composableResult.value);

  return ok(parts.join('\n'));
};
