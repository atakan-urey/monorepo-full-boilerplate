# ============================================================================
# Monorepo Makefile - Build, Test, Deploy
# ============================================================================

.PHONY: help install dev build test lint clean docker-build docker-push k8s-deploy

# Colors
CYAN := \033[36m
GREEN := \033[32m
YELLOW := \033[33m
RESET := \033[0m

# Variables
DOCKER_REGISTRY ?= ghcr.io
DOCKER_ORG ?= your-org
VERSION ?= $(shell git describe --tags --always --dirty 2>/dev/null || echo "dev")
COMMIT_SHA ?= $(shell git rev-parse --short HEAD 2>/dev/null || echo "unknown")
BUILD_DATE ?= $(shell date -u +"%Y-%m-%dT%H:%M:%SZ")

# Kubernetes
K8S_NAMESPACE ?= default
K8S_CONTEXT ?= $(shell kubectl config current-context)

# ============================================================================
# HELP
# ============================================================================

help: ## Show this help
	@echo "$(CYAN)Available commands:$(RESET)"
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "  $(GREEN)%-20s$(RESET) %s\n", $$1, $$2}'

# ============================================================================
# DEVELOPMENT
# ============================================================================

install: ## Install dependencies
	@echo "$(CYAN)Installing dependencies...$(RESET)"
	pnpm install

dev: ## Start development servers
	@echo "$(CYAN)Starting development...$(RESET)"
	pnpm dev

dev-backend: ## Start backend only
	@echo "$(CYAN)Starting backend...$(RESET)"
	pnpm --filter "./packages/backend/*" dev

dev-frontend: ## Start frontend only
	@echo "$(CYAN)Starting frontend...$(RESET)"
	pnpm --filter "./packages/frontend/*" dev

# ============================================================================
# BUILD
# ============================================================================

build: ## Build all packages
	@echo "$(CYAN)Building all packages...$(RESET)"
	pnpm build

build-backend: ## Build backend packages
	@echo "$(CYAN)Building backend...$(RESET)"
	pnpm --filter "./packages/backend/*" build

build-frontend: ## Build frontend packages
	@echo "$(CYAN)Building frontend...$(RESET)"
	pnpm --filter "./packages/frontend/*" build

build-shared: ## Build shared packages
	@echo "$(CYAN)Building shared packages...$(RESET)"
	pnpm --filter "./packages/shared/*" build

# ============================================================================
# TEST
# ============================================================================

test: ## Run all tests
	@echo "$(CYAN)Running tests...$(RESET)"
	pnpm test

test-unit: ## Run unit tests
	@echo "$(CYAN)Running unit tests...$(RESET)"
	pnpm test:unit

test-integration: ## Run integration tests
	@echo "$(CYAN)Running integration tests...$(RESET)"
	pnpm test:integration

test-e2e: ## Run e2e tests
	@echo "$(CYAN)Running e2e tests...$(RESET)"
	pnpm test:e2e

test-coverage: ## Run tests with coverage
	@echo "$(CYAN)Running tests with coverage...$(RESET)"
	pnpm test:coverage

# ============================================================================
# LINT & FORMAT
# ============================================================================

lint: ## Run linters
	@echo "$(CYAN)Running linters...$(RESET)"
	pnpm lint

lint-fix: ## Fix lint errors
	@echo "$(CYAN)Fixing lint errors...$(RESET)"
	pnpm lint:fix

format: ## Format code
	@echo "$(CYAN)Formatting code...$(RESET)"
	pnpm format

typecheck: ## Run TypeScript type check
	@echo "$(CYAN)Type checking...$(RESET)"
	pnpm typecheck

# ============================================================================
# DOCKER
# ============================================================================

docker-build: ## Build Docker images
	@echo "$(CYAN)Building Docker images...$(RESET)"
	@for service in api-gateway user-service; do \
		echo "Building $$service..."; \
		docker build \
			--build-arg VERSION=$(VERSION) \
			--build-arg COMMIT_SHA=$(COMMIT_SHA) \
			--build-arg BUILD_DATE=$(BUILD_DATE) \
			-t $(DOCKER_REGISTRY)/$(DOCKER_ORG)/$$service:$(VERSION) \
			-t $(DOCKER_REGISTRY)/$(DOCKER_ORG)/$$service:latest \
			-f devops/docker/$$service/Dockerfile \
			.; \
	done

docker-push: ## Push Docker images
	@echo "$(CYAN)Pushing Docker images...$(RESET)"
	@for service in api-gateway user-service; do \
		echo "Pushing $$service..."; \
		docker push $(DOCKER_REGISTRY)/$(DOCKER_ORG)/$$service:$(VERSION); \
		docker push $(DOCKER_REGISTRY)/$(DOCKER_ORG)/$$service:latest; \
	done

docker-up: ## Start Docker Compose
	@echo "$(CYAN)Starting Docker Compose...$(RESET)"
	docker compose up -d

docker-down: ## Stop Docker Compose
	@echo "$(CYAN)Stopping Docker Compose...$(RESET)"
	docker compose down

docker-logs: ## Show Docker logs
	docker compose logs -f

docker-clean: ## Clean Docker resources
	@echo "$(YELLOW)Cleaning Docker resources...$(RESET)"
	docker compose down -v --rmi local
	docker system prune -f

# ============================================================================
# KUBERNETES
# ============================================================================

k8s-context: ## Show current K8s context
	@echo "$(CYAN)Current context: $(K8S_CONTEXT)$(RESET)"
	@echo "$(CYAN)Namespace: $(K8S_NAMESPACE)$(RESET)"

k8s-deploy: ## Deploy to Kubernetes
	@echo "$(CYAN)Deploying to Kubernetes...$(RESET)"
	kubectl apply -k devops/k8s/overlays/$(ENV)

k8s-deploy-dev: ## Deploy to development
	@$(MAKE) k8s-deploy ENV=development

k8s-deploy-staging: ## Deploy to staging
	@$(MAKE) k8s-deploy ENV=staging

k8s-deploy-prod: ## Deploy to production
	@echo "$(YELLOW)⚠️  Deploying to PRODUCTION$(RESET)"
	@read -p "Are you sure? [y/N] " confirm && [ "$$confirm" = "y" ] || exit 1
	@$(MAKE) k8s-deploy ENV=production

k8s-status: ## Show deployment status
	@echo "$(CYAN)Deployment status:$(RESET)"
	kubectl get pods -n $(K8S_NAMESPACE)
	@echo ""
	kubectl get svc -n $(K8S_NAMESPACE)

k8s-logs: ## Show pod logs
	kubectl logs -f -l app=$(APP) -n $(K8S_NAMESPACE)

k8s-rollback: ## Rollback deployment
	@echo "$(YELLOW)Rolling back $(APP)...$(RESET)"
	kubectl rollout undo deployment/$(APP) -n $(K8S_NAMESPACE)

# ============================================================================
# DATABASE
# ============================================================================

db-migrate: ## Run database migrations
	@echo "$(CYAN)Running migrations...$(RESET)"
	pnpm migration:run

db-rollback: ## Rollback last migration
	@echo "$(YELLOW)Rolling back migration...$(RESET)"
	pnpm migration:revert

db-seed: ## Seed database
	@echo "$(CYAN)Seeding database...$(RESET)"
	pnpm seed

db-reset: ## Reset database (dangerous!)
	@echo "$(YELLOW)⚠️  Resetting database$(RESET)"
	@read -p "Are you sure? This will DELETE all data! [y/N] " confirm && [ "$$confirm" = "y" ] || exit 1
	pnpm migration:revert:all
	pnpm migration:run
	pnpm seed

# ============================================================================
# INFRASTRUCTURE
# ============================================================================

infra-up: ## Start infrastructure (Docker)
	@echo "$(CYAN)Starting infrastructure...$(RESET)"
	docker compose -f docker-compose.infra.yml up -d

infra-down: ## Stop infrastructure
	@echo "$(CYAN)Stopping infrastructure...$(RESET)"
	docker compose -f docker-compose.infra.yml down

infra-logs: ## Show infrastructure logs
	docker compose -f docker-compose.infra.yml logs -f

# ============================================================================
# OBSERVABILITY
# ============================================================================

obs-up: ## Start observability stack
	@echo "$(CYAN)Starting observability stack...$(RESET)"
	docker compose -f docker-compose.observability.yml up -d

obs-down: ## Stop observability stack
	docker compose -f docker-compose.observability.yml down

grafana: ## Open Grafana
	open http://localhost:3001

prometheus: ## Open Prometheus
	open http://localhost:9090

# ============================================================================
# UTILITIES
# ============================================================================

clean: ## Clean build artifacts
	@echo "$(YELLOW)Cleaning build artifacts...$(RESET)"
	pnpm clean
	rm -rf node_modules/.cache
	rm -rf coverage
	rm -rf .turbo

clean-all: clean ## Deep clean (includes node_modules)
	@echo "$(YELLOW)Deep cleaning...$(RESET)"
	find . -name "node_modules" -type d -prune -exec rm -rf '{}' +
	find . -name "dist" -type d -prune -exec rm -rf '{}' +

deps-update: ## Update dependencies
	@echo "$(CYAN)Updating dependencies...$(RESET)"
	pnpm update --latest

deps-check: ## Check for outdated dependencies
	@echo "$(CYAN)Checking dependencies...$(RESET)"
	pnpm outdated

# ============================================================================
# CI
# ============================================================================

ci: lint typecheck test build ## Run CI pipeline locally
	@echo "$(GREEN)✓ CI passed$(RESET)"

pre-commit: lint-fix format typecheck ## Run before commit
	@echo "$(GREEN)✓ Pre-commit checks passed$(RESET)"

# ============================================================================
# RELEASE
# ============================================================================

release-patch: ## Create patch release
	@echo "$(CYAN)Creating patch release...$(RESET)"
	pnpm version patch
	git push --follow-tags

release-minor: ## Create minor release
	@echo "$(CYAN)Creating minor release...$(RESET)"
	pnpm version minor
	git push --follow-tags

release-major: ## Create major release
	@echo "$(YELLOW)Creating major release...$(RESET)"
	pnpm version major
	git push --follow-tags
