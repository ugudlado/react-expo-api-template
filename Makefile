.DEFAULT_GOAL := help
.PHONY: help install dev build lint lint-fix format check test clean

help: ## Show this help
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | \
		awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-12s\033[0m %s\n", $$1, $$2}'

install: ## Install dependencies (and git hooks)
	pnpm install

dev: ## Start dev servers (server + ui)
	pnpm dev

build: ## Build all packages
	pnpm build

lint: ## Lint all packages
	pnpm lint

lint-fix: ## Lint and auto-fix all packages
	pnpm lint:fix

format: ## Format sources with prettier
	pnpm format

check: ## Type-check all packages
	pnpm check

test: ## Run tests
	pnpm test

clean: ## Remove build artifacts and node_modules
	pnpm -r exec rm -rf dist build coverage
	rm -rf node_modules
