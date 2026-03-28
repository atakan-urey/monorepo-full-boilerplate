#!/bin/bash
# =============================================================================
# Service Health Check Script
# =============================================================================
# Waits for all required services to be healthy before running tests.
# Used in CI/CD pipelines and local development.
#
# Usage:
#   ./scripts/wait-for-services.sh
#   POSTGRES_HOST=localhost REDIS_HOST=localhost ./scripts/wait-for-services.sh
#
# Environment Variables:
#   POSTGRES_HOST   - PostgreSQL host (default: postgres)
#   POSTGRES_PORT   - PostgreSQL port (default: 5432)
#   POSTGRES_USER   - PostgreSQL user (default: test)
#   REDIS_HOST      - Redis host (default: redis)
#   REDIS_PORT      - Redis port (default: 6379)
#   KAFKA_HOST      - Kafka host (default: kafka)
#   KAFKA_PORT      - Kafka port (default: 9092)
#   MONGODB_HOST    - MongoDB host (default: mongodb)
#   MONGODB_PORT    - MongoDB port (default: 27017)
#   WAIT_TIMEOUT    - Max wait time in seconds (default: 120)
#   SKIP_POSTGRES   - Skip PostgreSQL check (default: false)
#   SKIP_REDIS      - Skip Redis check (default: false)
#   SKIP_KAFKA      - Skip Kafka check (default: false)
#   SKIP_MONGODB    - Skip MongoDB check (default: false)
# =============================================================================

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Configuration with defaults
POSTGRES_HOST="${POSTGRES_HOST:-postgres}"
POSTGRES_PORT="${POSTGRES_PORT:-5432}"
POSTGRES_USER="${POSTGRES_USER:-test}"
REDIS_HOST="${REDIS_HOST:-redis}"
REDIS_PORT="${REDIS_PORT:-6379}"
KAFKA_HOST="${KAFKA_HOST:-kafka}"
KAFKA_PORT="${KAFKA_PORT:-9092}"
MONGODB_HOST="${MONGODB_HOST:-mongodb}"
MONGODB_PORT="${MONGODB_PORT:-27017}"
WAIT_TIMEOUT="${WAIT_TIMEOUT:-120}"

# Skip flags
SKIP_POSTGRES="${SKIP_POSTGRES:-false}"
SKIP_REDIS="${SKIP_REDIS:-false}"
SKIP_KAFKA="${SKIP_KAFKA:-false}"
SKIP_MONGODB="${SKIP_MONGODB:-false}"

# Counters
TOTAL_WAIT=0
CHECK_INTERVAL=2

echo -e "${YELLOW}=== Service Health Check ===${NC}"
echo "Timeout: ${WAIT_TIMEOUT}s"
echo ""

# Function to check if a TCP port is open
wait_for_tcp() {
  local host=$1
  local port=$2
  local service=$3
  local start_time=$(date +%s)

  echo -n "Waiting for ${service} (${host}:${port})..."

  while ! nc -z "$host" "$port" 2>/dev/null; do
    local elapsed=$(($(date +%s) - start_time))
    if [ $elapsed -ge $WAIT_TIMEOUT ]; then
      echo -e " ${RED}TIMEOUT${NC}"
      return 1
    fi
    sleep $CHECK_INTERVAL
    echo -n "."
  done

  local elapsed=$(($(date +%s) - start_time))
  echo -e " ${GREEN}OK${NC} (${elapsed}s)"
  return 0
}

# Function to check PostgreSQL
wait_for_postgres() {
  local start_time=$(date +%s)

  echo -n "Waiting for PostgreSQL (${POSTGRES_HOST}:${POSTGRES_PORT})..."

  # First wait for TCP
  while ! nc -z "$POSTGRES_HOST" "$POSTGRES_PORT" 2>/dev/null; do
    local elapsed=$(($(date +%s) - start_time))
    if [ $elapsed -ge $WAIT_TIMEOUT ]; then
      echo -e " ${RED}TIMEOUT (TCP)${NC}"
      return 1
    fi
    sleep $CHECK_INTERVAL
    echo -n "."
  done

  # Then check if PostgreSQL is ready to accept connections
  if command -v pg_isready &> /dev/null; then
    while ! pg_isready -h "$POSTGRES_HOST" -p "$POSTGRES_PORT" -U "$POSTGRES_USER" -q 2>/dev/null; do
      local elapsed=$(($(date +%s) - start_time))
      if [ $elapsed -ge $WAIT_TIMEOUT ]; then
        echo -e " ${RED}TIMEOUT (pg_isready)${NC}"
        return 1
      fi
      sleep $CHECK_INTERVAL
      echo -n "."
    done
  fi

  local elapsed=$(($(date +%s) - start_time))
  echo -e " ${GREEN}OK${NC} (${elapsed}s)"
  return 0
}

# Function to check Redis
wait_for_redis() {
  local start_time=$(date +%s)

  echo -n "Waiting for Redis (${REDIS_HOST}:${REDIS_PORT})..."

  # First wait for TCP
  while ! nc -z "$REDIS_HOST" "$REDIS_PORT" 2>/dev/null; do
    local elapsed=$(($(date +%s) - start_time))
    if [ $elapsed -ge $WAIT_TIMEOUT ]; then
      echo -e " ${RED}TIMEOUT (TCP)${NC}"
      return 1
    fi
    sleep $CHECK_INTERVAL
    echo -n "."
  done

  # Then check Redis PING
  if command -v redis-cli &> /dev/null; then
    while ! redis-cli -h "$REDIS_HOST" -p "$REDIS_PORT" ping 2>/dev/null | grep -q "PONG"; do
      local elapsed=$(($(date +%s) - start_time))
      if [ $elapsed -ge $WAIT_TIMEOUT ]; then
        echo -e " ${RED}TIMEOUT (PING)${NC}"
        return 1
      fi
      sleep $CHECK_INTERVAL
      echo -n "."
    done
  fi

  local elapsed=$(($(date +%s) - start_time))
  echo -e " ${GREEN}OK${NC} (${elapsed}s)"
  return 0
}

# Function to check Kafka
wait_for_kafka() {
  local start_time=$(date +%s)

  echo -n "Waiting for Kafka (${KAFKA_HOST}:${KAFKA_PORT})..."

  # Wait for TCP port
  while ! nc -z "$KAFKA_HOST" "$KAFKA_PORT" 2>/dev/null; do
    local elapsed=$(($(date +%s) - start_time))
    if [ $elapsed -ge $WAIT_TIMEOUT ]; then
      echo -e " ${RED}TIMEOUT (TCP)${NC}"
      return 1
    fi
    sleep $CHECK_INTERVAL
    echo -n "."
  done

  # Additional wait for Kafka to be fully ready
  # Kafka needs extra time after TCP is available
  sleep 5

  local elapsed=$(($(date +%s) - start_time))
  echo -e " ${GREEN}OK${NC} (${elapsed}s)"
  return 0
}

# Function to check MongoDB
wait_for_mongodb() {
  local start_time=$(date +%s)

  echo -n "Waiting for MongoDB (${MONGODB_HOST}:${MONGODB_PORT})..."

  # Wait for TCP port
  while ! nc -z "$MONGODB_HOST" "$MONGODB_PORT" 2>/dev/null; do
    local elapsed=$(($(date +%s) - start_time))
    if [ $elapsed -ge $WAIT_TIMEOUT ]; then
      echo -e " ${RED}TIMEOUT (TCP)${NC}"
      return 1
    fi
    sleep $CHECK_INTERVAL
    echo -n "."
  done

  # Check MongoDB if mongosh is available
  if command -v mongosh &> /dev/null; then
    while ! mongosh --host "$MONGODB_HOST" --port "$MONGODB_PORT" --eval "db.adminCommand('ping')" --quiet 2>/dev/null; do
      local elapsed=$(($(date +%s) - start_time))
      if [ $elapsed -ge $WAIT_TIMEOUT ]; then
        echo -e " ${RED}TIMEOUT (ping)${NC}"
        return 1
      fi
      sleep $CHECK_INTERVAL
      echo -n "."
    done
  fi

  local elapsed=$(($(date +%s) - start_time))
  echo -e " ${GREEN}OK${NC} (${elapsed}s)"
  return 0
}

# Main execution
FAILED=0

# PostgreSQL
if [ "$SKIP_POSTGRES" != "true" ]; then
  if ! wait_for_postgres; then
    FAILED=1
  fi
fi

# Redis
if [ "$SKIP_REDIS" != "true" ]; then
  if ! wait_for_redis; then
    FAILED=1
  fi
fi

# Kafka
if [ "$SKIP_KAFKA" != "true" ]; then
  if ! wait_for_kafka; then
    FAILED=1
  fi
fi

# MongoDB
if [ "$SKIP_MONGODB" != "true" ]; then
  if ! wait_for_mongodb; then
    FAILED=1
  fi
fi

echo ""

if [ $FAILED -eq 1 ]; then
  echo -e "${RED}=== Some services failed to start ===${NC}"
  exit 1
else
  echo -e "${GREEN}=== All services are ready ===${NC}"
  exit 0
fi
