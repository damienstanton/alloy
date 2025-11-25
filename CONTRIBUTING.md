# Contributing to Alloy

Thank you for your interest in contributing to Alloy! This document provides guidelines and instructions for contributing to the project.

## Code of Conduct

Be respectful, inclusive, and professional in all interactions. We're building tools to help developers, and we welcome contributions from everyone.

## Getting Started

### Prerequisites

- Node.js 18+ and npm 9+
- TypeScript 5.3+
- Git
- (Optional) Xcode 15+ for Swift testing (macOS only)
- (Optional) Android Studio Hedgehog+ for Kotlin testing

### Setup Development Environment

1. **Fork and Clone**

   ```bash
   git fork https://github.com/damienstanton/alloy
   cd alloy
   ```

2. **Install Dependencies**

   ```bash
   npm install
   ```

3. **Build All Packages**

   ```bash
   npm run build
   ```

4. **Run Tests**

   ```bash
   npm test
   ```

5. **Create a Branch**
   ```bash
   git checkout -b feature/your-feature-name
   ```

## Development Workflow

### 1. Understanding the Codebase

Read these documents first:

- [PLAN.md](PLAN.md) - Implementation roadmap
- [alloy-design-doc.md](alloy-design-doc.md) - System architecture
- [.github/copilot-instructions.md](.github/copilot-instructions.md) - Coding guidelines

### 2. Project Structure

```
alloy/
├── packages/
│   ├── core/          # Shared types and utilities
│   ├── parser/        # TSX/TypeScript parser
│   ├── analyzer/      # Component analysis
│   ├── generator-swift/    # SwiftUI code generation
│   ├── generator-compose/  # Compose code generation
│   └── cli/           # Command-line interface
├── examples/          # Example components
├── docs/              # Documentation
└── tests/             # Integration tests
```

### 3. Coding Standards

We follow strict type-theoretic principles:

#### TypeScript Guidelines

**✅ DO:**

```typescript
// Use const and destructuring
const { name, age } = user;

// Pure functions
const add = (a: number, b: number): number => a + b;

// Discriminated unions
type Result<T, E> = { tag: 'ok'; value: T } | { tag: 'err'; error: E };

// Branded types
type Email = string & { readonly __brand: 'Email' };

// Result for error handling
const parseEmail = (s: string): Result<Email, string> => {
  // implementation
};
```

**❌ DON'T:**

```typescript
// No classes
class Person { ... }

// No enums (use unions)
enum Color { Red, Green }

// No exceptions in library code
throw new Error("...");

// No any
const data: any = ...;

// No mutation
let count = 0;
count++;
```

#### Type System Rules

1. **Enable strict mode** in all `tsconfig.json`
2. **Forbid `any`** - use `unknown` with type guards
3. **Use `Result<T, E>`** instead of throwing exceptions
4. **Prefer immutable data structures**
5. **One export per file** (named after the file)

See [.github/copilot-instructions.md](.github/copilot-instructions.md) for complete guidelines.

### 4. Testing Requirements

All contributions must include tests:

#### Unit Tests

```typescript
// packages/parser/__tests__/component-parser.test.ts
describe('ComponentParser', () => {
  it('should parse functional component', () => {
    const source = `const Btn = () => <button>Click</button>`;
    const result = parser.parse(source);
    expect(result.tag).toBe('ok');
    expect(result.value.type).toBe('FunctionComponent');
  });
});
```

#### Integration Tests

```typescript
// packages/__tests__/end-to-end.test.ts
it('should transpile Button to SwiftUI', async () => {
  const tsx = readFileSync('./fixtures/Button.tsx', 'utf-8');
  const result = await transpile(tsx, { target: ['swift'] });
  expect(result.swift).toContain('struct ButtonView: View');
});
```

#### Snapshot Tests

```typescript
it('matches SwiftUI snapshot', () => {
  const result = generate(component);
  expect(result).toMatchSnapshot();
});
```

### 5. Commit Conventions

We use [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<scope>): <description>

[optional body]

[optional footer]
```

**Types:**

- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation only
- `style`: Code style (formatting, no logic change)
- `refactor`: Code change that neither fixes a bug nor adds a feature
- `perf`: Performance improvement
- `test`: Adding or updating tests
- `chore`: Maintenance tasks

**Examples:**

```bash
feat(parser): add support for arrow function components
fix(generator-swift): correct property wrapper generation for @State
docs(readme): update installation instructions
test(analyzer): add type mapping edge cases
```

### 6. Pull Request Process

1. **Update Tests**
   - Add/update unit tests
   - Add/update integration tests
   - Ensure all tests pass: `npm test`

2. **Update Documentation**
   - Update relevant markdown files
   - Add TSDoc comments for public APIs
   - Update PLAN.md checkboxes if applicable

3. **Run Linters**

   ```bash
   npm run lint
   npm run format
   ```

4. **Commit Changes**

   ```bash
   git add .
   git commit -m "feat(parser): add JSX fragment support"
   ```

5. **Push and Create PR**

   ```bash
   git push origin feature/your-feature-name
   ```

   Then create a pull request on GitHub with:
   - Clear title and description
   - Reference to related issues
   - Screenshots/examples if applicable
   - Checklist of completed items

6. **Address Review Feedback**
   - Respond to comments
   - Make requested changes
   - Push updates to the same branch

## Types of Contributions

### 🐛 Bug Reports

Create an issue with:

- Clear, descriptive title
- Steps to reproduce
- Expected vs. actual behavior
- Environment details (OS, Node version, etc.)
- Minimal code example

### 💡 Feature Requests

Create an issue with:

- Use case description
- Proposed solution
- Alternative approaches considered
- Willingness to implement

### 📝 Documentation

- Fix typos and improve clarity
- Add examples and tutorials
- Translate documentation
- Improve API documentation

### 🔧 Code Contributions

#### Good First Issues

Look for issues labeled `good-first-issue`:

- Small, well-defined scope
- Clear acceptance criteria
- Guidance provided

#### Component Mappings

Add new TSX → SwiftUI/Compose mappings:

1. Add parser support in `packages/parser/`
2. Add analyzer logic in `packages/analyzer/`
3. Add generator templates in `packages/generator-*/`
4. Add tests for each layer
5. Add example in `examples/`

#### Style Transformers

Add new CSS property mappings:

1. Parse property in `packages/analyzer/style-parser.ts`
2. Map to SwiftUI modifier in `packages/generator-swift/modifiers/`
3. Map to Compose modifier in `packages/generator-compose/modifiers/`
4. Add tests and examples

### 🧪 Testing

- Write property-based tests for parsers
- Add visual regression tests
- Improve test coverage
- Add platform compilation tests

## Recognition

Contributors will be:

- Listed in release notes
- Added to CONTRIBUTORS.md
- Mentioned in project README
- Eligible for maintainer status (for sustained contributions)

## Questions?

- **General Questions**: [GitHub Discussions](https://github.com/damienstanton/alloy/discussions)
- **Bug Reports**: [GitHub Issues](https://github.com/damienstanton/alloy/issues)
- **Design Questions**: Comment on relevant issue or discussion

## License

By contributing to Alloy, you agree that your contributions will be licensed under the project's license (see LICENSE file).

---

**Thank you for contributing to Alloy!** 🎉

Every contribution, no matter how small, helps make cross-platform development better for everyone.
