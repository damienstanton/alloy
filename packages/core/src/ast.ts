// AST base types for Alloy transpiler
// Following type-theoretic principles: types are specifications

/**
 * Source location in original file
 * Enables precise error reporting
 */
export type SourceLocation = {
  readonly file: string;
  readonly line: number;
  readonly column: number;
};

/**
 * Base AST Node
 * All nodes carry location information for error reporting
 */
export type ASTNode = {
  readonly kind: string;
  readonly loc?: SourceLocation;
};

/**
 * TypeScript type representations
 */
export type TSType =
  | {
      readonly kind: 'primitive';
      readonly name:
        | 'string'
        | 'number'
        | 'boolean'
        | 'void'
        | 'null'
        | 'undefined'
        | 'unknown'
        | 'any';
    }
  | { readonly kind: 'array'; readonly elementType: TSType }
  | { readonly kind: 'optional'; readonly baseType: TSType }
  | { readonly kind: 'union'; readonly types: readonly TSType[] }
  | { readonly kind: 'function'; readonly params: readonly TSType[]; readonly returnType: TSType }
  | { readonly kind: 'object'; readonly properties: readonly Property[] }
  | { readonly kind: 'reference'; readonly name: string; readonly typeArgs?: readonly TSType[] }
  | { readonly kind: 'literal'; readonly value: string | number | boolean };

/**
 * Object type property
 */
export type Property = {
  readonly name: string;
  readonly type: TSType;
  readonly optional: boolean;
  readonly readonly: boolean;
};

/**
 * Component prop definition
 */
export type PropDefinition = {
  readonly name: string;
  readonly type: TSType;
  readonly optional: boolean;
  readonly defaultValue?: Expression;
};

/**
 * JSX attribute
 */
export type JSXAttribute = {
  readonly name: string;
  readonly value: Expression | string;
  readonly loc?: SourceLocation;
};

/**
 * JSX child node
 */
export type JSXChild =
  | { readonly kind: 'element'; readonly element: JSXElement }
  | { readonly kind: 'text'; readonly text: string }
  | { readonly kind: 'expression'; readonly expression: Expression };

/**
 * JSX element
 */
export type JSXElement = ASTNode & {
  readonly kind: 'jsx-element';
  readonly tagName: string;
  readonly attributes: readonly JSXAttribute[];
  readonly children: readonly JSXChild[];
  readonly selfClosing: boolean;
};

/**
 * Expression types (simplified for Phase 1)
 */
export type Expression =
  | { readonly kind: 'identifier'; readonly name: string }
  | { readonly kind: 'literal'; readonly value: string | number | boolean | null }
  | {
      readonly kind: 'binary';
      readonly operator: string;
      readonly left: Expression;
      readonly right: Expression;
    }
  | { readonly kind: 'unary'; readonly operator: string; readonly operand: Expression }
  | { readonly kind: 'call'; readonly callee: Expression; readonly args: readonly Expression[] }
  | { readonly kind: 'member'; readonly object: Expression; readonly property: string }
  | {
      readonly kind: 'conditional';
      readonly test: Expression;
      readonly consequent: Expression;
      readonly alternate: Expression;
    }
  | { readonly kind: 'arrow'; readonly params: readonly string[]; readonly body: Expression }
  | { readonly kind: 'object'; readonly properties: readonly { key: string; value: Expression }[] }
  | { readonly kind: 'array'; readonly elements: readonly Expression[] }
  | { readonly kind: 'jsx'; readonly element: JSXElement };

/**
 * React hook call
 */
export type HookCall = {
  readonly kind: 'hook';
  readonly hookName: string;
  readonly args: readonly Expression[];
  readonly loc?: SourceLocation;
};

/**
 * Component definition
 */
export type Component = ASTNode & {
  readonly kind: 'component';
  readonly name: string;
  readonly props: readonly PropDefinition[];
  readonly body: ComponentBody;
  readonly exportType: 'default' | 'named' | 'none';
};

/**
 * Component body (simplified for Phase 1)
 */
export type ComponentBody = {
  readonly hooks: readonly HookCall[];
  readonly jsx: JSXElement;
};

/**
 * Import declaration
 */
export type ImportDeclaration = ASTNode & {
  readonly kind: 'import';
  readonly source: string;
  readonly specifiers: readonly ImportSpecifier[];
};

/**
 * Import specifier
 */
export type ImportSpecifier =
  | { readonly kind: 'default'; readonly local: string }
  | { readonly kind: 'named'; readonly imported: string; readonly local: string }
  | { readonly kind: 'namespace'; readonly local: string };

/**
 * Module represents a complete TSX file
 */
export type Module = {
  readonly imports: readonly ImportDeclaration[];
  readonly components: readonly Component[];
  readonly loc?: SourceLocation;
};
