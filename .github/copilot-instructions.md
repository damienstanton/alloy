# TypeScript, Swift & Kotlin Type Theory Guidelines

## Philosophy: Computational Trilogy

> Propositions are types. Proofs are programs. Evaluation is simplification.

Write TypeScript as a typed functional/procedural language. Types are specifications; runtime values are witnessing proofs. Design with type-state, refinement, and symbolic indexing to emulate dependent types where practical.

Accrete features — never duplicate logic.

Project Purpose: This codebase is explicitly designed to compile TSX components into analogous SwiftUI and Jetpack Compose components. A TSX component (function of props → JSX subtree) is treated as a pure declarative view specification. The compiler/transformer ensures safe auto-conversion so humans and agents write TSX once, and obtain native SwiftUI `View` structs and Compose `@Composable` functions preserving:

1. Props shape and refinement types
2. Structural layout hierarchy
3. Styling/modifier semantics (mapped to SwiftUI modifiers / Compose Modifiers)
4. Stateful annotations (TypeScript state hooks ↔ SwiftUI `@State/@Binding` ↔ Compose `remember`/state holders)
5. Side-effect boundaries (effects become environment interactions or lifecycle observers)

Goal: Prove correctness of conversion via static shape equivalence; witness platform specifics via generated Swift/Kotlin. Illegal states remain unrepresentable across all three layers.

## Language Subset (TypeScript)

**USE:**

- `const`, destructuring, pattern matching (`switch`/`if`)
- Pure functions, higher-order functions, closures
- `type`, `interface` (for data only), branded types
- Template literal types, mapped types, conditional types
- Symbolic indexing: `T[K]`, `T[K1][K2]`, recursive type operators
- Algebraic data types via discriminated unions
- Generators for effect sequencing
- Modules (`import`/`export`), never namespaces

**NEVER:**

- Classes, `this`, `new`, prototypes, inheritance
- `enum` (use `as const` unions)
- `interface` with methods (data-only contracts)
- Mutation (prefer `const`, structural updates)
- `any`, `unknown` only when explicitly justified

## Language Subset (Swift)

**USE:**

- `struct` for immutable view declarations; `enum` for ADTs / state machines
- Protocols for behavior abstraction; associated types when modeling containers
- `Result<T, E>`, `Optional<T>` for fallible / nullable flows
- Property wrappers: `@State`, `@Binding`, `@Environment`, `@ObservedObject` (avoid overuse). Keep state minimal and push computation to pure functions.
- Pattern matching with `switch` over enums; exhaustive handling
- Value semantics; prefer `let` over `var`
- Generic functions and extensions for reusable algorithms
- `ViewBuilder` for composite child views

**NEVER:**

- Force unwraps (`!`) or `try!` in production/library code
- Hidden reference cycles; capture lists must be explicit on closures referencing self-like contexts
- Massive view structs with unrelated responsibilities (compose smaller views)
- Side effects inside `body`; move to intents/actions or observable objects
- Global mutable state; prefer dependency injection via environment values

## Language Subset (Kotlin / Compose)

**USE:**

- Top-level pure functions and `@Composable` functions for UI
- `data class` for props/state models; `sealed class`/`sealed interface` for ADTs
- Immutability: prefer `val`; restrict `var` to localized mutation
- Null-safety and sealed hierarchies to represent optional/variant states
- `Result` patterns via sealed types; avoid throwing except boundary layers
- Coroutines + `Flow` / `StateFlow` for async and reactive state
- `remember` + `derivedStateOf` for memoized computations; hoist state upward
- Composition local providers for scoped dependencies

**NEVER:**

- `lateinit` except when absolutely unavoidable; prefer explicit nullable or delegated properties
- UI logic relying on side-effect order instead of data-driven recomposition
- Blocking calls inside composables; use suspend / coroutine context
- Shared mutable singletons for state; prefer DI + flows
- Unsealed polymorphic hierarchies where exhaustive matching is desired

## Core Patterns

### 1. Algebraic Data Types (Canonical Form)

```typescript
// Sum type with tag discrimination
type Result<T, E> = { tag: 'ok'; value: T } | { tag: 'err'; error: E };

// Constructor functions (named, not methods)
const ok = <T, E = never>(value: T): Result<T, E> => ({ tag: 'ok', value });

const err = <T = never, E = unknown>(error: E): Result<T, E> => ({ tag: 'err', error });

// Pattern matching = proof by cases
const match = <T, E, R>(
  result: Result<T, E>,
  cases: {
    ok: (value: T) => R;
    err: (error: E) => R;
  }
): R => {
  switch (result.tag) {
    case 'ok':
      return cases.ok(result.value);
    case 'err':
      return cases.err(result.error);
  }
};
```

### 2. Branded Types (Runtime Refinement)

```typescript
// Opaque nominal type via branding
type EmailAddress = string & { readonly __brand: 'EmailAddress' };

// Smart constructor = proof obligation
const emailAddress = (s: string): Result<EmailAddress, string> => {
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return regex.test(s) ? ok(s as EmailAddress) : err(`Invalid email: ${s}`);
};

// Only valid emails inhabit the type
const sendEmail = (to: EmailAddress, body: string): void => {
  // to is proven valid by construction
};
```

### 3. Symbolic Indexing for Higher-Kinded Types

```typescript
// HKT encoding via symbolic indexing
interface HKT {
  readonly type: unknown;
}

interface TypeClass<F extends HKT> {
  map: <A, B>(fa: F & { type: A }, f: (a: A) => B) => F & { type: B };
}

// Concrete instance
interface OptionHKT extends HKT {
  readonly type: unknown;
}

type Option<A> = { tag: 'some'; value: A } | ({ tag: 'none' } & OptionHKT & { type: A });

const OptionFunctor: TypeClass<OptionHKT> = {
  map: (fa, f) =>
    fa.tag === 'some' ? ({ tag: 'some', value: f(fa.value) } as any) : ({ tag: 'none' } as any),
};
```

### 4. Algebraic Effects via Generators

```typescript
// Effect signature (free monad style)
type Eff<R> = Generator<Command, R, any>;

type Command = { tag: 'log'; message: string } | { tag: 'read'; key: string };

// Program as generator = syntax tree
function* program(): Eff<number> {
  yield { tag: 'log', message: 'Starting' };
  const x: string = yield { tag: 'read', key: 'count' };
  return parseInt(x, 10);
}

// Interpreter = fold over free structure
const interpret = <R>(
  eff: Eff<R>,
  handlers: {
    log: (msg: string) => void;
    read: (key: string) => string;
  }
): R => {
  let result = eff.next();
  while (!result.done) {
    const cmd = result.value;
    switch (cmd.tag) {
      case 'log':
        handlers.log(cmd.message);
        result = eff.next();
        break;
      case 'read':
        const value = handlers.read(cmd.key);
        result = eff.next(value);
        break;
    }
  }
  return result.value;
};
```

### 5. Type-State Machines

```typescript
// States as types (protocol correctness)
type Closed = { tag: 'closed' };
type Open<T> = { tag: 'open'; data: T };

type File<S> = { state: S };

// Transitions preserve invariants
const open = <T>(data: T): File<Open<T>> => ({ state: { tag: 'open', data } });

const close = <T>(f: File<Open<T>>): File<Closed> => ({ state: { tag: 'closed' } });

const write = <T>(f: File<Open<T>>, data: T): File<Open<T>> => ({ state: { tag: 'open', data } });

// Type error: cannot write to closed file
// const bad = write(close(open("hello")), "world");
```

## Anti-Patterns

❌ **Avoid:**

- Classes with state and methods (use closures or modules)
- Inheritance hierarchies (use composition and ADTs)
- Implicit `this` (always explicit parameters)
- Unconstrained generics without variance (prefer bounded/indexed)
- Side effects without effect tracking (use generators or IO type)

## Style

- **Names:** `camelCase` for values/functions, `PascalCase` for types
- **Modules:** One primary export per file, named after file
- **Imports:** Explicit, grouped (stdlib → external → local)
- **Comments:** Explain _why_, not _what_. Types document signatures.
- **Errors:** Return `Result<T, E>`, never throw (unless FFI boundary)

## Type-Level Techniques

```typescript
// Length-indexed vectors via template literals
type Nat = '0' | `S${Nat}`;
type Vec<T, N extends Nat> = N extends '0'
  ? []
  : N extends `S${infer N1 extends Nat}`
    ? [T, ...Vec<T, N1>]
    : never;

// Proof that concatenation preserves length
const append = <T, N1 extends Nat, N2 extends Nat>(
  v1: Vec<T, N1>,
  v2: Vec<T, N2>
): Vec<T, `${N1}${N2}`> => [...v1, ...v2] as any;
```

---

**Discipline:** Every type is a proposition. Every function is a constructive proof. Every module is a theory. Design for totality, encode invariants, eliminate bugs by making illegal states unrepresentable.

## Cross-Language Mapping (TSX ↔ SwiftUI ↔ Compose)

Mapping Principles:

1. Component Signature: `const Component = (props: P): JSX` ↔ `struct Component: View { let props: P; var body: some View }` ↔ `@Composable fun Component(props: P)`.
2. Props: TSX interface → Swift `struct P` (immutable) → Kotlin `data class P`.
3. Children: JSX nested tags → SwiftUI nested view builders → Compose nested composable calls.
4. Conditional Rendering: TS `cond ? <A/> : <B/>` ↔ Swift `if cond { A() } else { B() }` ↔ Compose `if (cond) A() else B()` ensuring exhaustiveness.
5. Lists: `{items.map(i => <Row key={i.id} {...i} />)}` ↔ `ForEach(items) { Row(props: $0) }` ↔ `items.forEach { Row(it) }` or `LazyColumn { items(items) { Row(it) } }` for virtualized lists.
6. State: React `useState<S>()` ↔ SwiftUI `@State private var s: S` ↔ Compose `var s by remember { mutableStateOf<S>(initial) }`.
7. Derived State: TSX memo / pure function → Swift computed property or helper function → Compose `derivedStateOf { ... }`.
8. Effects: React `useEffect` ↔ Swift `onAppear/Task` / environment dependencies ↔ Compose `LaunchedEffect(key)`.
9. Styling: `className`/style object → SwiftUI modifiers chain (`.padding().foregroundColor()`) → Compose modifier chain (`Modifier.padding().color()`). Mapping must preserve order-stable semantics and idempotency.
10. Accessibility: JSX attributes (`aria-*`) → SwiftUI accessibility modifiers → Compose `semantics { ... }` block.

Invariant Preservation:

- Structural: Tree shape preserved; sibling ordering stable.
- Referential: Keys map to `id` properties for diffing (SwiftUI identifies via `ForEach(id:)`; Compose lists via keys).
- State Domain: Type-state conversions maintain same variant cardinality (sealed ↔ enum ↔ union types).

Example Mapping:

TypeScript (TSX):

```typescript
type ButtonProps = { label: string; onPress: () => void };
export const ButtonPrimary = ({ label, onPress }: ButtonProps) => (
  <button className="btn-primary" onClick={onPress}>{label}</button>
);
```

SwiftUI:

```swift
struct ButtonProps { let label: String; let onPress: () -> Void }
struct ButtonPrimary: View {
  let props: ButtonProps
  var body: some View {
    Button(action: props.onPress) { Text(props.label) }
      .buttonStyle(PrimaryButtonStyle())
  }
}
```

Compose:

```kotlin
data class ButtonProps(val label: String, val onPress: () -> Unit)
@Composable
fun ButtonPrimary(props: ButtonProps) {
  Button(onClick = props.onPress, modifier = Modifier.primaryButton()) {
    Text(props.label)
  }
}
```

Conversion Pipeline Outline:

1. Parse TSX → AST with typed props (leveraging TypeScript checker)
2. Normalize style/modifier list → canonical ordered array
3. Generate intermediate view IR (tree of nodes: ViewNode { kind; props; children; modifiers; state; })
4. Emit SwiftUI code: map nodes to `View` structs/functions; produce stable `id` for ForEach; attach modifiers.
5. Emit Compose code: map nodes to `@Composable` functions; ensure remember/state holders inserted only where required.
6. Validate: shape equivalence (node counts, depth), prop field parity, state variable cardinality.
7. Produce diagnostics if mapping unsupported (e.g., unsupported CSS property) with recommendation.

Anti-Patterns in Mapping:

- Embedding platform-specific imperative code inside TSX (breaks portability); use abstracted effect layer.
- Relying on DOM-only attributes without semantic analogs; wrap them in declarative modifier descriptors.
- Overloading props with untyped dynamic bags (`Record<string, any>`); enforce branded prop types.

Testing Strategy:

- Golden snapshot tests of IR ↔ generated Swift/Kotlin
- Property-based tests: random prop/state generation preserving invariants
- Round-trip (generate → parse back partial structure) where feasible for assurance.
