# Code Cleanup Analysis - Alloy Project

## Summary

The Alloy repository contains:

1. **New Alloy Transpiler** (`packages/`) - Active, Phase 1 complete, 284 tests passing
2. **Legacy Recos Demo** (`ios/`, `android/`, `js/`) - Prototype/demo applications, no longer needed for core transpiler

## Files to DELETE (Legacy Recos Demo)

### iOS Demo Application (`ios/`)

**Status**: Legacy prototype demo - NOT NEEDED for Alloy transpiler
**Dependencies**: None on Alloy packages
**Recommendation**: DELETE entire directory

Files:

- `ios/Alloy/` - Demo app (all .swift files)
- `ios/Pods/` - CocoaPods dependencies
- `ios/Alloy.xcodeproj/` - Xcode project
- `ios/Alloy.xcworkspace/` - Xcode workspace
- `ios/Podfile`, `ios/Podfile.lock` - CocoaPods config
- `ios/README.md` - Empty "TODO" file

**Reason**: This is the old Recos demo application that demonstrates runtime JSX evaluation. The new Alloy transpiler generates native code at build time, not runtime.

### Android Demo Application (`android/`)

**Status**: Legacy prototype demo - NOT NEEDED for Alloy transpiler
**Dependencies**: None on Alloy packages
**Recommendation**: DELETE entire directory

Files:

- `android/app/` - Demo app
- `android/lib/` - Runtime library for old Recos
- `android/build.gradle`, `android/settings.gradle` - Build config
- `android/gradle/`, `android/gradlew`, `android/gradlew.bat` - Gradle wrapper

**Reason**: Same as iOS - this demonstrates the old Recos runtime approach.

### Old TypeScript Compiler (`js/`)

**Status**: Legacy prototype compiler - REPLACED by new packages
**Dependencies**: None on Alloy packages
**Recommendation**: DELETE entire directory

Files:

- `js/cli/` - Old CLI compiler (babel-based)
- `js/lib/` - Old library
- `js/test/` - Test TSX files for old compiler

**Reason**: The old `js/cli/cli.js` compiler uses Babel to parse TSX and generate bundle files. The new Alloy transpiler (`packages/`) uses TypeScript Compiler API and generates native Swift/Kotlin directly.

### Documentation Images

**Status**: Demo-specific images
**Recommendation**: KEEP only logo, DELETE demo GIFs

Keep:

- `imgs/logo.png` - Project logo
- `imgs/design.jpeg` - Architecture diagram

Delete:

- `imgs/recyclerview_demo.gif` - Old demo
- `imgs/ios_demo.gif` - Old demo

### Legacy Documentation

**Status**: Outdated or redundant
**Recommendation**: DELETE

Files:

- `alloy-design-doc.md` - Superseded by PLAN.md and README.md
- `ios/README.md` - Empty "TODO" file

## Files to KEEP

### Active Alloy Transpiler (`packages/`)

**Status**: Active development, Phase 1 complete

- ✅ `packages/core/` - Core types and utilities
- ✅ `packages/parser/` - TSX parser (121 tests)
- ✅ `packages/analyzer/` - Type mapper (46 tests)
- ✅ `packages/generator-swift/` - SwiftUI generator (19 tests)
- ✅ `packages/generator-compose/` - Compose generator (18 tests)

### Configuration & Documentation

- ✅ `README.md` - Updated for Alloy
- ✅ `PLAN.md` - Implementation roadmap
- ✅ `MIGRATION.md` - Migration guide from Recos
- ✅ `CONTRIBUTING.md` - Contribution guidelines
- ✅ `LICENSE` - MIT license
- ✅ `Makefile` - NEW workspace automation
- ✅ `package.json` - Monorepo config
- ✅ `pnpm-workspace.yaml` - Workspace config
- ✅ `tsconfig.json` - TypeScript config
- ✅ `vitest.config.ts` - Test config
- ✅ `.github/copilot-instructions.md` - Type theory guidelines

### Tooling Configuration

- ✅ `.eslintrc.js` - Linting
- ✅ `.prettierrc.json` - Formatting
- ✅ `.gitignore` - Git ignore rules
- ✅ `.npmrc` - npm config
- ✅ `.husky/` - Git hooks

## Impact Analysis

### Before Cleanup

- Total directories: ~15
- Total TS files: 42 (Alloy) + old js/cli code
- Lines of code: ~7,801 (Alloy only)
- Legacy code: ~10,000+ lines (ios/android/js)

### After Cleanup

- Total directories: ~10
- Total TS files: 42 (Alloy only)
- Lines of code: ~7,801 (Alloy only)
- Legacy code: 0 lines

### Benefits

1. **Clarity**: Remove confusion between old Recos runtime and new Alloy transpiler
2. **Maintainability**: Focus on single codebase
3. **Repository size**: Reduce by ~50%
4. **Onboarding**: Clearer for new contributors
5. **CI/CD**: Simpler build pipelines

## Cleanup Commands

```bash
# Delete iOS demo
rm -rf ios/

# Delete Android demo
rm -rf android/

# Delete old JS compiler
rm -rf js/

# Delete legacy docs
rm -f alloy-design-doc.md

# Delete demo GIFs (keep logo and design diagram)
rm -f imgs/recyclerview_demo.gif imgs/ios_demo.gif

# Update .gitignore to remove iOS/Android specific entries (optional)
```

## Migration Notes

### For Users of Old Recos

- Old: Runtime JSX interpreter with `.bundle` files
- New: Build-time transpiler generating native Swift/Kotlin

### Breaking Changes

- No more runtime bundle loading
- No more JavaScript-style evaluation
- Pure native code generation

## Recommendations

1. **Archive before deletion**: Tag current state as `v0.0.1-recos-final` for historical reference
2. **Update README**: Remove references to old demo
3. **Update MIGRATION.md**: Add note about demo removal
4. **Keep examples/**: Empty directory for future examples

## Timeline

- Phase 1 (DONE): Core transpiler complete
- Phase 2 (NEXT): State management
- Phase 3: Layout system
- Phase 4: Production tooling (CLI with build-time transpilation)

At Phase 4, we may add new example projects showing the _generated_ Swift/Kotlin code, but those will be created from the transpiler output, not hand-written demos.
