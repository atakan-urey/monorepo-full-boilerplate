#!/bin/bash
# ============================================================================
# Deploy Script - Unified deployment for all environments
# ============================================================================

set -euo pipefail

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"
DOCKER_REGISTRY="${DOCKER_REGISTRY:-ghcr.io}"
DOCKER_ORG="${DOCKER_ORG:-your-org}"
VERSION="${VERSION:-$(git describe --tags --always --dirty 2>/dev/null || echo "dev")}"

# Functions
log_info() { echo -e "${CYAN}[INFO]${NC} $1"; }
log_success() { echo -e "${GREEN}[SUCCESS]${NC} $1"; }
log_warn() { echo -e "${YELLOW}[WARN]${NC} $1"; }
log_error() { echo -e "${RED}[ERROR]${NC} $1"; exit 1; }

show_usage() {
    cat << EOF
Usage: $(basename "$0") [OPTIONS] COMMAND [ARGS]

Deployment script for the monorepo.

Commands:
  build       Build Docker images
  push        Push Docker images to registry
  deploy      Deploy to Kubernetes
  rollback    Rollback deployment
  status      Show deployment status

Options:
  -e, --env       Environment (development, staging, production)
  -s, --service   Service name (api-gateway, user-service, etc.)
  -v, --version   Version tag (default: git describe)
  -n, --namespace Kubernetes namespace
  -h, --help      Show this help

Examples:
  $(basename "$0") build -s api-gateway
  $(basename "$0") push -s api-gateway -v 1.0.0
  $(basename "$0") deploy -e staging -s api-gateway
  $(basename "$0") rollback -e production -s api-gateway
EOF
}

# Parse arguments
ENVIRONMENT=""
SERVICE=""
NAMESPACE=""

while [[ $# -gt 0 ]]; do
    case $1 in
        -e|--env)
            ENVIRONMENT="$2"
            shift 2
            ;;
        -s|--service)
            SERVICE="$2"
            shift 2
            ;;
        -v|--version)
            VERSION="$2"
            shift 2
            ;;
        -n|--namespace)
            NAMESPACE="$2"
            shift 2
            ;;
        -h|--help)
            show_usage
            exit 0
            ;;
        build|push|deploy|rollback|status)
            COMMAND="$1"
            shift
            ;;
        *)
            log_error "Unknown option: $1"
            ;;
    esac
done

# Validate
if [[ -z "${COMMAND:-}" ]]; then
    show_usage
    exit 1
fi

# Set defaults
NAMESPACE="${NAMESPACE:-$ENVIRONMENT}"

# ============================================================================
# COMMANDS
# ============================================================================

cmd_build() {
    log_info "Building Docker image: $SERVICE:$VERSION"
    
    local dockerfile="$ROOT_DIR/devops/docker/$SERVICE/Dockerfile"
    
    if [[ ! -f "$dockerfile" ]]; then
        log_error "Dockerfile not found: $dockerfile"
    fi
    
    docker build \
        --build-arg VERSION="$VERSION" \
        --build-arg COMMIT_SHA="$(git rev-parse --short HEAD)" \
        --build-arg BUILD_DATE="$(date -u +"%Y-%m-%dT%H:%M:%SZ")" \
        -t "$DOCKER_REGISTRY/$DOCKER_ORG/$SERVICE:$VERSION" \
        -t "$DOCKER_REGISTRY/$DOCKER_ORG/$SERVICE:latest" \
        -f "$dockerfile" \
        "$ROOT_DIR"
    
    log_success "Built $SERVICE:$VERSION"
}

cmd_push() {
    log_info "Pushing Docker image: $SERVICE:$VERSION"
    
    docker push "$DOCKER_REGISTRY/$DOCKER_ORG/$SERVICE:$VERSION"
    docker push "$DOCKER_REGISTRY/$DOCKER_ORG/$SERVICE:latest"
    
    log_success "Pushed $SERVICE:$VERSION"
}

cmd_deploy() {
    if [[ -z "$ENVIRONMENT" ]]; then
        log_error "Environment is required for deploy"
    fi
    
    log_info "Deploying $SERVICE to $ENVIRONMENT"
    
    # Safety check for production
    if [[ "$ENVIRONMENT" == "production" ]]; then
        log_warn "⚠️  You are about to deploy to PRODUCTION!"
        read -p "Are you sure? [y/N] " -n 1 -r
        echo
        if [[ ! $REPLY =~ ^[Yy]$ ]]; then
            log_info "Deployment cancelled"
            exit 0
        fi
    fi
    
    local overlay_dir="$ROOT_DIR/devops/k8s/overlays/$ENVIRONMENT"
    
    if [[ ! -d "$overlay_dir" ]]; then
        log_error "Overlay not found: $overlay_dir"
    fi
    
    # Apply Kustomize
    kubectl apply -k "$overlay_dir" -n "$NAMESPACE"
    
    # Wait for rollout
    if [[ -n "$SERVICE" ]]; then
        log_info "Waiting for rollout..."
        kubectl rollout status deployment/"$SERVICE" -n "$NAMESPACE" --timeout=300s
    fi
    
    log_success "Deployed to $ENVIRONMENT"
}

cmd_rollback() {
    if [[ -z "$SERVICE" ]]; then
        log_error "Service is required for rollback"
    fi
    
    log_warn "Rolling back $SERVICE in $NAMESPACE"
    
    kubectl rollout undo deployment/"$SERVICE" -n "$NAMESPACE"
    kubectl rollout status deployment/"$SERVICE" -n "$NAMESPACE" --timeout=300s
    
    log_success "Rollback complete"
}

cmd_status() {
    log_info "Deployment status for $NAMESPACE"
    
    echo ""
    echo "=== Deployments ==="
    kubectl get deployments -n "$NAMESPACE" -o wide
    
    echo ""
    echo "=== Pods ==="
    kubectl get pods -n "$NAMESPACE" -o wide
    
    echo ""
    echo "=== Services ==="
    kubectl get services -n "$NAMESPACE"
    
    if [[ -n "$SERVICE" ]]; then
        echo ""
        echo "=== Recent Events for $SERVICE ==="
        kubectl get events -n "$NAMESPACE" --field-selector involvedObject.name="$SERVICE" --sort-by='.lastTimestamp' | tail -10
    fi
}

# ============================================================================
# MAIN
# ============================================================================

case "$COMMAND" in
    build)
        [[ -z "$SERVICE" ]] && log_error "Service is required for build"
        cmd_build
        ;;
    push)
        [[ -z "$SERVICE" ]] && log_error "Service is required for push"
        cmd_push
        ;;
    deploy)
        cmd_deploy
        ;;
    rollback)
        cmd_rollback
        ;;
    status)
        cmd_status
        ;;
    *)
        log_error "Unknown command: $COMMAND"
        ;;
esac
