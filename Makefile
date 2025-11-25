.PHONY: help build test clean install lint format typecheck all swift-check android-check coverage watch

# Default target
.DEFAULT_GOAL := help

# Color codes for output
BLUE := \033[0;34m
GREEN := \033[0;32m
YELLOW := \033[0;33m
RED := \033[0;31m
NC := \033[0m # No Color

help: ## Display this help message
	@echo "$(BLUE)Alloy - Type-safe TSX to SwiftUI/Compose Transpiler$(NC)"
	@echo ""
	@echo "$(GREEN)Available targets:$(NC)"
	@awk 'BEGIN {FS = ":.*##"; printf ""} /^[a-zA-Z_-]+:.*?##/ { printf "  $(YELLOW)%-20s$(NC) %s\n", $$1, $$2 } /^##@/ { printf "\n$(BLUE)%s$(NC)\n", substr($$0, 5) } ' $(MAKEFILE_LIST)

##@ Development

install: ## Install all dependencies (pnpm + iOS/Android if needed)
	@echo "$(BLUE)Installing TypeScript dependencies...$(NC)"
	pnpm install
	@echo "$(GREEN)✓ Dependencies installed$(NC)"

build: ## Build all TypeScript packages
	@echo "$(BLUE)Building TypeScript packages...$(NC)"
	pnpm run build
	@echo "$(GREEN)✓ Build complete$(NC)"

clean: ## Clean all build artifacts
	@echo "$(BLUE)Cleaning build artifacts...$(NC)"
	pnpm run clean
	rm -rf packages/*/dist
	rm -rf packages/*/.test-output
	rm -rf .test-output
	rm -rf node_modules/.cache
	@echo "$(GREEN)✓ Clean complete$(NC)"

##@ Testing

test: test-codegen ## Run all tests including code generation tests
	@echo "$(BLUE)Running test suite...$(NC)"
	pnpm run test
	@echo "$(GREEN)✓ All tests complete$(NC)"

test-watch: ## Run tests in watch mode
	@echo "$(BLUE)Running tests in watch mode...$(NC)"
	pnpm run test:watch

test-ui: ## Run tests with UI
	@echo "$(BLUE)Opening test UI...$(NC)"
	pnpm run test:ui

coverage: ## Generate test coverage report
	@echo "$(BLUE)Generating coverage report...$(NC)"
	pnpm run test:coverage
	@echo "$(GREEN)✓ Coverage report generated$(NC)"

##@ Code Quality

format: ## Format code with Prettier
	@echo "$(BLUE)Formatting code...$(NC)"
	pnpm run format
	@echo "$(GREEN)✓ Format complete$(NC)"

format-check: ## Check code formatting
	@echo "$(BLUE)Checking code formatting...$(NC)"
	pnpm run format:check

typecheck: ## Run TypeScript type checking
	@echo "$(BLUE)Running type checker...$(NC)"
	pnpm run typecheck
	@echo "$(GREEN)✓ Type check complete$(NC)"

##@ Platform Checks

swift-check: ## Check if Swift compiler is available
	@echo "$(BLUE)Checking Swift installation...$(NC)"
	@if command -v swift >/dev/null 2>&1; then \
		swift --version; \
		echo "$(GREEN)✓ Swift compiler available$(NC)"; \
	else \
		echo "$(YELLOW)⚠ Swift compiler not found$(NC)"; \
		echo "  Install Xcode from the App Store (macOS only)"; \
		exit 1; \
	fi

android-check: ## Check if Gradle/Android SDK is available
	@echo "$(BLUE)Checking Android/Gradle installation...$(NC)"
	@if command -v gradle >/dev/null 2>&1; then \
		gradle --version | head -3; \
		echo "$(GREEN)✓ Gradle available$(NC)"; \
	else \
		echo "$(YELLOW)⚠ Gradle not found$(NC)"; \
		echo "  Install from https://gradle.org/install/"; \
	fi
	@if [ -n "$$ANDROID_HOME" ]; then \
		echo "$(GREEN)✓ ANDROID_HOME set: $$ANDROID_HOME$(NC)"; \
	else \
		echo "$(YELLOW)⚠ ANDROID_HOME not set$(NC)"; \
	fi

platform-checks: swift-check android-check ## Run all platform checks

test-swift-gen: ## Test Swift code generation and compile with swiftc (end-to-end)
	@echo "$(BLUE)Testing Swift code generation (with swiftc compilation)...$(NC)"
	@pnpm test swift-compile.test
	@echo "$(GREEN)✓ Swift generation and compilation tests passed$(NC)"

test-kotlin-gen: ## Test Kotlin code generation and compile with kotlinc (end-to-end)
	@echo "$(BLUE)Testing Kotlin code generation (with kotlinc compilation)...$(NC)"
	@pnpm test compose-compile.test
	@echo "$(GREEN)✓ Kotlin generation and compilation tests passed$(NC)"

test-codegen: test-swift-gen test-kotlin-gen ## Test all code generation

##@ Composite Targets

all: clean install build test typecheck ## Run full build pipeline
	@echo ""
	@echo "$(GREEN)========================================$(NC)"
	@echo "$(GREEN)✓ All tasks completed successfully$(NC)"
	@echo "$(GREEN)========================================$(NC)"

.PHONY: ci
ci: install typecheck test ## CI pipeline: install, typecheck, test
	@echo "$(GREEN)✓ CI pipeline complete$(NC)"

.PHONY: pre-commit
pre-commit: format typecheck test ## Pre-commit checks: format, typecheck, test
	@echo "$(GREEN)✓ Pre-commit checks passed$(NC)"

.PHONY: validate
validate: typecheck test test-codegen ## Run type checking, tests, and code generation tests
	@echo "$(GREEN)✓ All validation passed$(NC)"

##@ Package-specific

build-core: ## Build only @alloy/core package
	@echo "$(BLUE)Building @alloy/core...$(NC)"
	cd packages/core && pnpm run build
	@echo "$(GREEN)✓ Core built$(NC)"

build-parser: ## Build only @alloy/parser package
	@echo "$(BLUE)Building @alloy/parser...$(NC)"
	cd packages/parser && pnpm run build
	@echo "$(GREEN)✓ Parser built$(NC)"

build-analyzer: ## Build only @alloy/analyzer package
	@echo "$(BLUE)Building @alloy/analyzer...$(NC)"
	cd packages/analyzer && pnpm run build
	@echo "$(GREEN)✓ Analyzer built$(NC)"

build-generators: ## Build both generator packages
	@echo "$(BLUE)Building generators...$(NC)"
	cd packages/generator-swift && pnpm run build
	cd packages/generator-compose && pnpm run build
	@echo "$(GREEN)✓ Generators built$(NC)"

test-core: ## Test only @alloy/core package
	@cd packages/core && pnpm run test

test-parser: ## Test only @alloy/parser package
	@cd packages/parser && pnpm run test

test-analyzer: ## Test only @alloy/analyzer package
	@cd packages/analyzer && pnpm run test

test-generators: ## Test both generator packages
	@cd packages/generator-swift && pnpm run test
	@cd packages/generator-compose && pnpm run test

##@ Documentation

docs: ## Generate documentation (placeholder for future)
	@echo "$(YELLOW)Documentation generation not yet implemented$(NC)"

##@ Stats

stats: ## Show project statistics
	@echo "$(BLUE)Project Statistics$(NC)"
	@echo "$(YELLOW)TypeScript files:$(NC)"
	@find packages -name "*.ts" -not -path "*/node_modules/*" -not -path "*/dist/*" | wc -l | xargs echo "  "
	@echo "$(YELLOW)Test files:$(NC)"
	@find packages -name "*.test.ts" -not -path "*/node_modules/*" | wc -l | xargs echo "  "
	@echo "$(YELLOW)Total lines of code:$(NC)"
	@find packages -name "*.ts" -not -path "*/node_modules/*" -not -path "*/dist/*" -exec cat {} \; | wc -l | xargs echo "  "

##@ Quick Development

dev: clean install build test ## Quick development cycle
	@echo "$(GREEN)✓ Development cycle complete$(NC)"

quick-test: ## Quick test without rebuilding
	@pnpm run test

watch: ## Watch mode for development
	@echo "$(BLUE)Starting watch mode...$(NC)"
	@echo "$(YELLOW)Run 'make quick-test' in another terminal to test$(NC)"
	@pnpm run test:watch
