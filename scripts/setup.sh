#!/bin/bash

set -e

echo "Setting up the boilerplate project..."

# Check for pnpm
if ! command -v pnpm &> /dev/null; then
    echo "pnpm is not installed. Installing..."
    npm install -g pnpm
fi

# Install dependencies
echo "Installing dependencies..."
pnpm install

# Copy environment file
if [ ! -f .env ]; then
    echo "Creating .env file from template..."
    cp .env.template .env
    echo "Please update the .env file with your configuration"
fi

# Build shared packages
echo "Building shared packages..."
pnpm --filter @boilerplate/types build
pnpm --filter @boilerplate/shared-backend build
pnpm --filter @boilerplate/shared-frontend build

echo "Setup complete!"
echo ""
echo "Available commands:"
echo "  pnpm dev          - Start all services in development mode"
echo "  pnpm build        - Build all packages"
echo "  pnpm test         - Run all tests"
echo "  pnpm lint         - Run linter"
echo "  pnpm docker:up    - Start Docker services"
echo "  pnpm docker:down  - Stop Docker services"
