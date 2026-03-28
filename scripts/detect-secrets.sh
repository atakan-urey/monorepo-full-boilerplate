#!/bin/bash
# ============================================
# Secret Detection Script
# ============================================
# Scans staged files for potential secrets
# Used by pre-commit hook and CI pipeline
# ============================================

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${YELLOW}🔍 Scanning for potential secrets...${NC}"

# Patterns that indicate potential secrets
# These are regex patterns that match common secret formats
PATTERNS=(
  # AWS - specific patterns only
  'AKIA[0-9A-Z]{16}'                                    # AWS Access Key ID

  # Generic secrets
  '-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----'    # Private keys

  # API Keys (specific prefixes)
  'sk-[a-zA-Z0-9]{32,}'                                # OpenAI API keys
  'sk_live_[a-zA-Z0-9]{24,}'                           # Stripe live keys
  'sk_test_[a-zA-Z0-9]{24,}'                           # Stripe test keys

  # Tokens
  'ghp_[a-zA-Z0-9]{36}'                                # GitHub personal access tokens
  'gho_[a-zA-Z0-9]{36}'                                # GitHub OAuth tokens
  'glpat-[a-zA-Z0-9\-]{20}'                            # GitLab personal access tokens
)

# Function to check if file should be ignored
should_ignore() {
  local file="$1"
  local basename_file
  basename_file=$(basename "$file")

  # Always ignore these patterns (hardcoded for reliability)
  # Lock files
  [[ "$basename_file" == "pnpm-lock.yaml" ]] && return 0
  [[ "$basename_file" == "package-lock.json" ]] && return 0
  [[ "$basename_file" == "yarn.lock" ]] && return 0

  # Type definition files
  [[ "$basename_file" == *.d.ts ]] && return 0

  # Markdown files
  [[ "$basename_file" == *.md ]] && return 0

  # Example files
  [[ "$basename_file" == *.example ]] && return 0
  [[ "$basename_file" == ".env.example" ]] && return 0

  # Test files
  [[ "$basename_file" == *.test.ts ]] && return 0
  [[ "$basename_file" == *.spec.ts ]] && return 0
  [[ "$basename_file" == *.test.js ]] && return 0
  [[ "$basename_file" == *.spec.js ]] && return 0

  # Path-based ignores
  [[ "$file" == *"/test-utils/"* ]] && return 0
  [[ "$file" == *"/fixtures/"* ]] && return 0
  [[ "$file" == *"/mocks/"* ]] && return 0
  [[ "$file" == *"/__mocks__/"* ]] && return 0
  [[ "$file" == *"/setup/"* ]] && return 0
  [[ "$file" == "tests/e2e/"* ]] && return 0
  [[ "$file" == "tests/templates/"* ]] && return 0
  [[ "$file" == "config/observability/"* ]] && return 0
  [[ "$file" == "docs/api/"* ]] && return 0

  # Docker compose files (dev/test configs)
  [[ "$basename_file" == docker-compose*.yml ]] && return 0
  [[ "$basename_file" == docker-compose*.yaml ]] && return 0

  return 1
}

# Files to scan (staged files or all files in CI)
if [ "$CI" = "true" ]; then
  # In CI, scan all tracked files
  ALL_FILES=$(git ls-files | grep -E '\.(ts|tsx|js|jsx|json|yaml|yml|env)$' | grep -v node_modules | grep -v '\.env\.example$')
else
  # Locally, scan only staged files
  ALL_FILES=$(git diff --cached --name-only --diff-filter=ACM | grep -E '\.(ts|tsx|js|jsx|json|yaml|yml|env)$' | grep -v '\.env\.example$' || true)
fi

# Filter out ignored files
FILES=""
for file in $ALL_FILES; do
  if ! should_ignore "$file"; then
    FILES="$FILES $file"
  fi
done
FILES=$(echo "$FILES" | xargs)

if [ -z "$FILES" ]; then
  echo -e "${GREEN}✅ No files to scan${NC}"
  exit 0
fi

FOUND_SECRETS=0

for pattern in "${PATTERNS[@]}"; do
  # Use grep to find matches
  MATCHES=$(echo "$FILES" | xargs grep -l -E "$pattern" 2>/dev/null || true)

  if [ -n "$MATCHES" ]; then
    echo -e "${RED}❌ Potential secret found matching pattern: $pattern${NC}"
    echo "$MATCHES" | while read -r file; do
      echo -e "   ${YELLOW}→ $file${NC}"
      # Show the line (redacted)
      grep -n -E "$pattern" "$file" 2>/dev/null | head -3 | while read -r line; do
        echo "      Line: $(echo "$line" | cut -d: -f1)"
      done
    done
    FOUND_SECRETS=1
  fi
done

# Check for .env files (should never be committed)
ENV_FILES=$(echo "$FILES" | grep -E '^\.env$|^\.env\.[^e]' | grep -v '\.example$' || true)
if [ -n "$ENV_FILES" ]; then
  echo -e "${RED}❌ .env file(s) detected in commit:${NC}"
  echo "$ENV_FILES" | while read -r file; do
    echo -e "   ${YELLOW}→ $file${NC}"
  done
  FOUND_SECRETS=1
fi

# Check for hardcoded localhost passwords that look real
HARDCODED=$(echo "$FILES" | xargs grep -l -E "(password|secret|key)\s*[:=]\s*['\"][^'\"]{20,}['\"]" 2>/dev/null | grep -v '\.example$' | grep -v 'test' || true)
if [ -n "$HARDCODED" ]; then
  echo -e "${YELLOW}⚠️  Potential hardcoded credentials (review manually):${NC}"
  echo "$HARDCODED" | while read -r file; do
    echo -e "   ${YELLOW}→ $file${NC}"
  done
fi

if [ $FOUND_SECRETS -eq 1 ]; then
  echo ""
  echo -e "${RED}═══════════════════════════════════════════════════${NC}"
  echo -e "${RED}  COMMIT BLOCKED: Potential secrets detected!${NC}"
  echo -e "${RED}═══════════════════════════════════════════════════${NC}"
  echo ""
  echo "Please remove secrets before committing."
  echo "If this is a false positive, you can:"
  echo "  1. Add the pattern to .secretignore"
  echo "  2. Use 'git commit --no-verify' (not recommended)"
  echo ""
  exit 1
fi

echo -e "${GREEN}✅ No secrets detected${NC}"
exit 0
