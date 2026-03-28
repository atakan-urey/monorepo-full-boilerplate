#!/bin/bash
# ============================================
# Production Test Server Deploy Script
# ============================================
# Bu script production test sunucusunda çalışır.
# GitLab CI tarafından otomatik olarak çağrılır.
#
# Kullanım:
#   ./scripts/deploy-prod-test.sh <project-name> <frontend-port> <api-port>
#
# Örnek:
#   ./scripts/deploy-prod-test.sh myapp 3100 3101
# ============================================

set -e

# ============================================
# Configuration
# ============================================
PROJECT_NAME="${1:-}"
FRONTEND_PORT="${2:-}"
API_PORT="${3:-}"

# Cloudflare API
CF_API_TOKEN="${CF_API_TOKEN:-}"
CF_ZONE_ID="${CF_ZONE_ID:-b34d4bfc2a2fcd769d57d35dd278f0e6}"
CF_ACCOUNT_ID="${CF_ACCOUNT_ID:-a5b4aa6986aa068cd809f3966089128b}"
CF_TUNNEL_ID="${CF_TUNNEL_ID:-435390bd-6b94-49f8-8347-c530d284403e}"

# Paths
PROJECTS_DIR="/home/projects"
CLOUDFLARED_CONFIG="/etc/cloudflared/config.yml"

# ============================================
# Validation
# ============================================
if [ -z "$PROJECT_NAME" ] || [ -z "$FRONTEND_PORT" ] || [ -z "$API_PORT" ]; then
    echo "❌ Usage: $0 <project-name> <frontend-port> <api-port>"
    echo "   Example: $0 myapp 3100 3101"
    exit 1
fi

if [ -z "$CF_API_TOKEN" ]; then
    echo "❌ CF_API_TOKEN environment variable is required"
    exit 1
fi

echo "🚀 Deploying ${PROJECT_NAME} to production test server..."
echo "   Frontend: https://${PROJECT_NAME}.startjump.ai (port ${FRONTEND_PORT})"
echo "   API: https://${PROJECT_NAME}-api.startjump.ai (port ${API_PORT})"

# ============================================
# Step 1: Create Cloudflare DNS Records
# ============================================
echo ""
echo "📡 Step 1: Creating Cloudflare DNS records..."

# Function to create or update DNS record
create_dns_record() {
    local subdomain="$1"
    local hostname="${subdomain}.startjump.ai"

    # Check if record exists
    existing=$(curl -s "https://api.cloudflare.com/client/v4/zones/${CF_ZONE_ID}/dns_records?name=${hostname}" \
        -H "Authorization: Bearer ${CF_API_TOKEN}" \
        -H "Content-Type: application/json" | jq -r '.result[0].id // empty')

    if [ -n "$existing" ]; then
        echo "   ✓ DNS record for ${hostname} already exists"
    else
        # Create CNAME record pointing to tunnel
        result=$(curl -s -X POST "https://api.cloudflare.com/client/v4/zones/${CF_ZONE_ID}/dns_records" \
            -H "Authorization: Bearer ${CF_API_TOKEN}" \
            -H "Content-Type: application/json" \
            --data "{
                \"type\": \"CNAME\",
                \"name\": \"${subdomain}\",
                \"content\": \"${CF_TUNNEL_ID}.cfargotunnel.com\",
                \"proxied\": true,
                \"ttl\": 1
            }")

        success=$(echo "$result" | jq -r '.success')
        if [ "$success" = "true" ]; then
            echo "   ✓ Created DNS record for ${hostname}"
        else
            echo "   ✗ Failed to create DNS record for ${hostname}"
            echo "     $(echo "$result" | jq -r '.errors[0].message // "Unknown error"')"
        fi
    fi
}

# Create frontend and API DNS records
create_dns_record "${PROJECT_NAME}"
create_dns_record "${PROJECT_NAME}-api"

# ============================================
# Step 2: Update Cloudflare Tunnel Config
# ============================================
echo ""
echo "🔧 Step 2: Updating Cloudflare Tunnel configuration..."

# Backup current config
sudo cp "${CLOUDFLARED_CONFIG}" "${CLOUDFLARED_CONFIG}.backup.$(date +%Y%m%d%H%M%S)"

# Check if ingress rules already exist for this project
if grep -q "hostname: ${PROJECT_NAME}.startjump.ai" "${CLOUDFLARED_CONFIG}"; then
    echo "   ✓ Tunnel rules for ${PROJECT_NAME} already exist"
else
    # Read current config, find the catch-all rule, insert new rules before it
    # Create temporary file with new rules
    cat > /tmp/new_ingress_rules.yml << EOF

  # ${PROJECT_NAME} - Frontend
  - hostname: ${PROJECT_NAME}.startjump.ai
    service: http://localhost:${FRONTEND_PORT}

  # ${PROJECT_NAME} - API
  - hostname: ${PROJECT_NAME}-api.startjump.ai
    service: http://localhost:${API_PORT}
    originRequest:
      noTLSVerify: true
EOF

    # Insert before catch-all rule (the last "- service: http_status:404")
    sudo sed -i "/# Catch-all/i\\
  # ${PROJECT_NAME} - Frontend\\
  - hostname: ${PROJECT_NAME}.startjump.ai\\
    service: http://localhost:${FRONTEND_PORT}\\
\\
  # ${PROJECT_NAME} - API\\
  - hostname: ${PROJECT_NAME}-api.startjump.ai\\
    service: http://localhost:${API_PORT}\\
    originRequest:\\
      noTLSVerify: true\\
" "${CLOUDFLARED_CONFIG}"

    echo "   ✓ Added tunnel rules for ${PROJECT_NAME}"

    # Restart cloudflared
    echo "   Restarting cloudflared..."
    sudo systemctl restart cloudflared
    sleep 3

    if systemctl is-active --quiet cloudflared; then
        echo "   ✓ cloudflared restarted successfully"
    else
        echo "   ✗ cloudflared failed to restart!"
        echo "   Restoring backup..."
        sudo cp "${CLOUDFLARED_CONFIG}.backup."* "${CLOUDFLARED_CONFIG}"
        sudo systemctl restart cloudflared
        exit 1
    fi
fi

# ============================================
# Step 3: Clone/Pull Project
# ============================================
echo ""
echo "📦 Step 3: Setting up project directory..."

PROJECT_DIR="${PROJECTS_DIR}/${PROJECT_NAME}"

if [ ! -d "$PROJECT_DIR" ]; then
    echo "   Creating project directory..."
    sudo mkdir -p "$PROJECT_DIR"
    sudo chown -R gitlab-runner:gitlab-runner "$PROJECT_DIR"
fi

cd "$PROJECT_DIR"

# If git repo exists, pull latest
if [ -d ".git" ]; then
    echo "   Pulling latest changes..."
    git pull origin main
else
    echo "   ⚠️  Git repository not found. Please clone manually or via CI."
fi

# ============================================
# Step 4: Docker Compose Up
# ============================================
echo ""
echo "🐳 Step 4: Starting Docker containers..."

# Export environment variables for docker-compose
export PROJECT_NAME
export FRONTEND_PORT
export API_PORT
export REDIS_PORT=$((6300 + ${FRONTEND_PORT: -2}))
export POSTGRES_PORT=$((5400 + ${FRONTEND_PORT: -2}))

echo "   Environment:"
echo "     PROJECT_NAME=${PROJECT_NAME}"
echo "     FRONTEND_PORT=${FRONTEND_PORT}"
echo "     API_PORT=${API_PORT}"
echo "     REDIS_PORT=${REDIS_PORT}"
echo "     POSTGRES_PORT=${POSTGRES_PORT}"

# Check if docker-compose file exists
COMPOSE_FILE="docker-compose.prod-test.yml"
if [ ! -f "$COMPOSE_FILE" ]; then
    COMPOSE_FILE="devops/docker/docker-compose.prod-test.yml"
fi

if [ ! -f "$COMPOSE_FILE" ]; then
    echo "   ✗ docker-compose.prod-test.yml not found!"
    exit 1
fi

# Build and start containers
docker compose -f "$COMPOSE_FILE" pull 2>/dev/null || true
docker compose -f "$COMPOSE_FILE" up -d --build

# ============================================
# Step 5: Health Check
# ============================================
echo ""
echo "🏥 Step 5: Health check..."

# Wait for services to start
sleep 10

# Check frontend
echo -n "   Frontend (port ${FRONTEND_PORT}): "
if curl -s -o /dev/null -w "%{http_code}" "http://localhost:${FRONTEND_PORT}" | grep -q "200\|301\|302"; then
    echo "✓ OK"
else
    echo "✗ Not responding (might still be starting)"
fi

# Check backend
echo -n "   Backend API (port ${API_PORT}): "
if curl -s -o /dev/null -w "%{http_code}" "http://localhost:${API_PORT}/health" | grep -q "200"; then
    echo "✓ OK"
else
    echo "✗ Not responding (might still be starting)"
fi

# ============================================
# Done!
# ============================================
echo ""
echo "✅ Deployment complete!"
echo ""
echo "📍 URLs:"
echo "   Frontend: https://${PROJECT_NAME}.startjump.ai"
echo "   API:      https://${PROJECT_NAME}-api.startjump.ai"
echo ""
echo "📊 Check container status:"
echo "   docker compose -f ${COMPOSE_FILE} ps"
echo "   docker compose -f ${COMPOSE_FILE} logs -f"
