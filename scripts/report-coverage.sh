#!/bin/bash

# ============================================
# Test Coverage Reporter
# ============================================
# Parses Jest coverage JSON and pushes metrics to Prometheus Pushgateway
#
# Usage:
#   ./scripts/report-coverage.sh [coverage-dir] [pushgateway-url]
#
# Example:
#   ./scripts/report-coverage.sh ./coverage http://localhost:9091
#
# Environment Variables:
#   COVERAGE_DIR         - Path to coverage directory (default: ./coverage)
#   PUSHGATEWAY_URL      - Prometheus Pushgateway URL
#   JOB_NAME             - Job name for Prometheus (default: test_coverage)
#   INSTANCE_NAME        - Instance name (default: ci)
#
# Required files:
#   coverage/coverage-summary.json - Jest coverage summary
# ============================================

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Configuration
COVERAGE_DIR="${1:-${COVERAGE_DIR:-./coverage}}"
PUSHGATEWAY_URL="${2:-${PUSHGATEWAY_URL:-http://localhost:9091}}"
JOB_NAME="${JOB_NAME:-test_coverage}"
INSTANCE_NAME="${INSTANCE_NAME:-ci}"

# File paths
SUMMARY_FILE="${COVERAGE_DIR}/coverage-summary.json"
METRICS_FILE="/tmp/coverage-metrics.prom"

echo "============================================"
echo "Test Coverage Reporter"
echo "============================================"
echo "Coverage Dir: ${COVERAGE_DIR}"
echo "Pushgateway: ${PUSHGATEWAY_URL}"
echo "Job Name: ${JOB_NAME}"
echo "============================================"

# Check if coverage file exists
if [ ! -f "$SUMMARY_FILE" ]; then
    echo -e "${RED}Error: Coverage summary file not found: ${SUMMARY_FILE}${NC}"
    echo "Run 'pnpm test:coverage' first to generate coverage data."
    exit 1
fi

# Check if jq is available
if ! command -v jq &> /dev/null; then
    echo -e "${RED}Error: jq is required but not installed.${NC}"
    echo "Install with: brew install jq (macOS) or apt-get install jq (Linux)"
    exit 1
fi

# Initialize metrics file
cat > "$METRICS_FILE" << EOF
# HELP test_coverage_percentage Test coverage percentage
# TYPE test_coverage_percentage gauge
# HELP test_coverage_covered Covered lines/branches/functions/statements
# TYPE test_coverage_covered gauge
# HELP test_coverage_total Total lines/branches/functions/statements
# TYPE test_coverage_total gauge
# HELP test_coverage_uncovered_lines Number of uncovered lines
# TYPE test_coverage_uncovered_lines gauge
# HELP test_coverage_total_lines Total lines of code
# TYPE test_coverage_total_lines gauge
EOF

echo ""
echo "Processing coverage data..."

# Parse coverage summary and generate metrics
jq -r 'to_entries | .[] | select(.key != "total") | .key' "$SUMMARY_FILE" | while read -r package; do
    # Extract package name (remove path prefix)
    package_name=$(echo "$package" | sed 's|.*/||' | sed 's|\..*||')

    # Skip if package_name is empty
    [ -z "$package_name" ] && continue

    # Get coverage data for this package
    lines_pct=$(jq -r ".\"${package}\".lines.pct // 0" "$SUMMARY_FILE")
    lines_total=$(jq -r ".\"${package}\".lines.total // 0" "$SUMMARY_FILE")
    lines_covered=$(jq -r ".\"${package}\".lines.covered // 0" "$SUMMARY_FILE")

    branches_pct=$(jq -r ".\"${package}\".branches.pct // 0" "$SUMMARY_FILE")
    branches_total=$(jq -r ".\"${package}\".branches.total // 0" "$SUMMARY_FILE")
    branches_covered=$(jq -r ".\"${package}\".branches.covered // 0" "$SUMMARY_FILE")

    functions_pct=$(jq -r ".\"${package}\".functions.pct // 0" "$SUMMARY_FILE")
    functions_total=$(jq -r ".\"${package}\".functions.total // 0" "$SUMMARY_FILE")
    functions_covered=$(jq -r ".\"${package}\".functions.covered // 0" "$SUMMARY_FILE")

    statements_pct=$(jq -r ".\"${package}\".statements.pct // 0" "$SUMMARY_FILE")
    statements_total=$(jq -r ".\"${package}\".statements.total // 0" "$SUMMARY_FILE")
    statements_covered=$(jq -r ".\"${package}\".statements.covered // 0" "$SUMMARY_FILE")

    # Calculate uncovered
    lines_uncovered=$((lines_total - lines_covered))

    # Write metrics
    cat >> "$METRICS_FILE" << EOF
test_coverage_percentage{package="${package_name}",type="lines"} ${lines_pct}
test_coverage_percentage{package="${package_name}",type="branches"} ${branches_pct}
test_coverage_percentage{package="${package_name}",type="functions"} ${functions_pct}
test_coverage_percentage{package="${package_name}",type="statements"} ${statements_pct}
test_coverage_covered{package="${package_name}",type="lines"} ${lines_covered}
test_coverage_covered{package="${package_name}",type="branches"} ${branches_covered}
test_coverage_covered{package="${package_name}",type="functions"} ${functions_covered}
test_coverage_covered{package="${package_name}",type="statements"} ${statements_covered}
test_coverage_total{package="${package_name}",type="lines"} ${lines_total}
test_coverage_total{package="${package_name}",type="branches"} ${branches_total}
test_coverage_total{package="${package_name}",type="functions"} ${functions_total}
test_coverage_total{package="${package_name}",type="statements"} ${statements_total}
test_coverage_uncovered_lines{package="${package_name}"} ${lines_uncovered}
test_coverage_total_lines{package="${package_name}"} ${lines_total}
EOF

    # Print summary
    printf "  %-30s Lines: %6.2f%%  Branches: %6.2f%%  Functions: %6.2f%%\n" \
        "$package_name" "$lines_pct" "$branches_pct" "$functions_pct"
done

# Add total metrics
echo ""
echo "Processing totals..."

total_lines_pct=$(jq -r '.total.lines.pct // 0' "$SUMMARY_FILE")
total_branches_pct=$(jq -r '.total.branches.pct // 0' "$SUMMARY_FILE")
total_functions_pct=$(jq -r '.total.functions.pct // 0' "$SUMMARY_FILE")
total_statements_pct=$(jq -r '.total.statements.pct // 0' "$SUMMARY_FILE")

total_lines=$(jq -r '.total.lines.total // 0' "$SUMMARY_FILE")
total_lines_covered=$(jq -r '.total.lines.covered // 0' "$SUMMARY_FILE")
total_lines_uncovered=$((total_lines - total_lines_covered))

cat >> "$METRICS_FILE" << EOF
test_coverage_percentage{package="total",type="lines"} ${total_lines_pct}
test_coverage_percentage{package="total",type="branches"} ${total_branches_pct}
test_coverage_percentage{package="total",type="functions"} ${total_functions_pct}
test_coverage_percentage{package="total",type="statements"} ${total_statements_pct}
test_coverage_uncovered_lines{package="total"} ${total_lines_uncovered}
test_coverage_total_lines{package="total"} ${total_lines}
EOF

echo ""
echo "============================================"
echo -e "Overall Coverage: Lines ${GREEN}${total_lines_pct}%${NC}"
echo "============================================"

# Push to Prometheus Pushgateway if URL is provided
if [ -n "$PUSHGATEWAY_URL" ] && [ "$PUSHGATEWAY_URL" != "none" ]; then
    echo ""
    echo "Pushing metrics to Pushgateway..."

    # Push metrics
    if curl -s --data-binary @"$METRICS_FILE" \
         "${PUSHGATEWAY_URL}/metrics/job/${JOB_NAME}/instance/${INSTANCE_NAME}" > /dev/null 2>&1; then
        echo -e "${GREEN}Metrics pushed successfully!${NC}"
    else
        echo -e "${YELLOW}Warning: Could not push metrics to Pushgateway.${NC}"
        echo "Pushgateway may not be running or URL is incorrect."
        echo "Metrics saved to: ${METRICS_FILE}"
    fi
else
    echo ""
    echo -e "${YELLOW}Skipping Pushgateway push (URL not provided or set to 'none')${NC}"
    echo "Metrics saved to: ${METRICS_FILE}"
fi

# Check coverage thresholds
echo ""
echo "Checking coverage thresholds..."

MIN_LINES=${MIN_LINES_COVERAGE:-80}
MIN_BRANCHES=${MIN_BRANCHES_COVERAGE:-70}
MIN_FUNCTIONS=${MIN_FUNCTIONS_COVERAGE:-80}

FAILED=0

if (( $(echo "$total_lines_pct < $MIN_LINES" | bc -l) )); then
    echo -e "${RED}FAIL: Line coverage (${total_lines_pct}%) is below threshold (${MIN_LINES}%)${NC}"
    FAILED=1
else
    echo -e "${GREEN}PASS: Line coverage (${total_lines_pct}%) meets threshold (${MIN_LINES}%)${NC}"
fi

if (( $(echo "$total_branches_pct < $MIN_BRANCHES" | bc -l) )); then
    echo -e "${RED}FAIL: Branch coverage (${total_branches_pct}%) is below threshold (${MIN_BRANCHES}%)${NC}"
    FAILED=1
else
    echo -e "${GREEN}PASS: Branch coverage (${total_branches_pct}%) meets threshold (${MIN_BRANCHES}%)${NC}"
fi

if (( $(echo "$total_functions_pct < $MIN_FUNCTIONS" | bc -l) )); then
    echo -e "${RED}FAIL: Function coverage (${total_functions_pct}%) is below threshold (${MIN_FUNCTIONS}%)${NC}"
    FAILED=1
else
    echo -e "${GREEN}PASS: Function coverage (${total_functions_pct}%) meets threshold (${MIN_FUNCTIONS}%)${NC}"
fi

echo ""

# Exit with error if coverage is below threshold (useful for CI)
if [ "$FAILED" -eq 1 ] && [ "${FAIL_ON_LOW_COVERAGE:-false}" = "true" ]; then
    echo -e "${RED}Coverage check failed!${NC}"
    exit 1
fi

echo "Done!"
