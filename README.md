# Alloy

![Alloy Logo](imgs/logo.png)

**A type-safe cross-platform transpiler for building native mobile UIs from TypeScript/TSX**

Alloy compiles TypeScript TSX components into native SwiftUI (iOS) and Jetpack Compose (Android) code, enabling developers to write declarative UI components once and deploy them with native performance on both platforms.

## Overview

Alloy transforms React-style TSX components into their platform-native equivalents while preserving:

- **Type Safety**: TypeScript types map to Swift and Kotlin type systems
- **State Management**: React hooks → SwiftUI property wrappers and Compose state
- **Layout Semantics**: Flexbox → native layout primitives (VStack/HStack and Column/Row)
- **Styling**: CSS-in-JS → platform-native modifiers
- **Best Practices**: Generated code follows official platform guidelines

## Philosophy

> Propositions are types. Proofs are programs. Evaluation is simplification.

Alloy is built on type-theoretic principles where types are specifications and runtime values are witnessing proofs. The transpiler ensures correctness through static shape equivalence, making illegal states unrepresentable across all three layers (TSX, SwiftUI, Compose).

## Project Status

✅ **Phase 1 Complete** - Core transpiler with 284 passing tests  
🚧 **Phase 2 In Progress** - State management hooks (useState, useEffect)

See [PLAN.md](PLAN.md) for the detailed implementation roadmap.

### Current Capabilities

- ✅ **TSX Parsing**: Full component detection, props extraction, JSX parsing
- ✅ **Type Mapping**: TypeScript → Swift/Kotlin type conversion
- ✅ **Code Generation**: SwiftUI View structs and Jetpack Compose functions
- ✅ **Testing**: 284 tests covering parser, analyzer, and generators
- 🚧 **State Hooks**: React hooks detection and platform mapping (Phase 2)
- 🚧 **Layout System**: Flexbox to native layout conversion (Phase 3)

## From Recos to Alloy

Alloy evolved from **Recos**, an experimental runtime TSX interpreter. Key differences:

| Aspect | Recos (Old) | Alloy (New) |
|--------|-------------|-------------|
| **Approach** | Runtime JS interpreter | Build-time transpiler |
| **Output** | Bundle files + runtime | Native Swift/Kotlin code |
| **Type Safety** | JavaScript types | Full TypeScript + native types |
| **Performance** | JS bridge overhead | Pure native performance |
| **Testing** | Limited | 284 tests with >90% coverage goal |

See [MIGRATION.md](MIGRATION.md) for details on migrating from Recos.

![Design Overview](imgs/design.jpeg)

## Quick Start

> **Note**: CLI tooling available in Phase 4. Currently, use the packages directly.

### Using the Transpiler (Phase 1)

```typescript
import { parseComponents } from '@alloy/parser';
import { generateSwiftUIComponent } from '@alloy/generator-swift';
import { generateComposeComponent } from '@alloy/generator-compose';

const tsxCode = `
export const Button = ({ label, onClick }: ButtonProps) => (
  <button onClick={onClick}>{label}</button>
);
`;

// Parse TSX
const parseResult = parseComponents(tsxCode);
if (parseResult.tag === 'ok') {
  const component = parseResult.value[0];
  
  // Generate Swift
  const swiftCode = generateSwiftUIComponent(component);
  
  // Generate Kotlin
  const kotlinCode = generateComposeComponent(component);
}
```

### Development Workflow

```bash
# Install dependencies
make install

# Build all packages
make build

# Run tests
make test

# Development cycle
make dev

# Platform checks
make platform-checks
```

See `make help` for all available commands.

## Documentation

- [Implementation Plan](PLAN.md) - Comprehensive development roadmap
- [Migration Guide](MIGRATION.md) - Changes from Recos prototype
- [Cleanup Analysis](CLEANUP.md) - Legacy code removal details
- [Contributing](CONTRIBUTING.md) - How to contribute to Alloy
- [Copilot Instructions](.github/copilot-instructions.md) - Type theory guidelines

## Requirements

### Development
- Node.js 18+ and npm 9+
- TypeScript 5.3+
- For Swift generation testing: Xcode 15+ (macOS only)
- For Kotlin generation testing: Android Studio Hedgehog+ with Kotlin 1.9+

### Runtime (Generated Code)
- **iOS**: iOS 16+ (for modern SwiftUI features)
- **Android**: API 24+ (Android 7.0+) with Jetpack Compose 1.5+

## License

MIT License - see [LICENSE](LICENSE) file for details.

Alloy builds upon the foundations of Recos. See LICENSE for attribution.

## Acknowledgments

Alloy is built on the foundation of **Recos** by the original contributors.

---

**Status**: 🚧 Active Development  
**Version**: 0.1.0-alpha  
**Last Updated**: November 2025
