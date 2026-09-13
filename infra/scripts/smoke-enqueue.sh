#!/usr/bin/env bash
# Synthetic smoke / canary for CI and staging soak.
# Fail-closed: non-200 health OR north-star smoke failure exits non-zero.
# Usage:
#   ./infra/scripts/smoke-enqueue.sh https://api.example.com staging
#   API_BASE_URL=https://api.example.com ./infra/scripts/smoke-enqueue.sh

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
BASE_URL="${1:-${API_BASE_URL:-http://localhost:8080}}"
ENVIRONMENT="${2:-${JOBORC_ENVIRONMENT:-local}}"

# Trim trailing slash
BASE_URL="${BASE_URL%/}"

# Staging public hosts usually block http:// customer webhooks — default extended off.
if [ "${ENVIRONMENT}" = "staging" ] || [ "${ENVIRONMENT}" = "production" ]; then
  export SMOKE_EXTENDED="${SMOKE_EXTENDED:-0}"
fi

echo "=== JobOrc smoke [env=${ENVIRONMENT}] ==="
echo "Target: ${BASE_URL}"

echo "Checking /healthz..."
HTTP_STATUS="$(curl -fsS -o /dev/null -w "%{http_code}" "${BASE_URL}/healthz" || true)"
if [ "${HTTP_STATUS}" != "200" ]; then
  echo "FAIL: /healthz returned ${HTTP_STATUS}"
  exit 1
fi
echo "OK /healthz"

echo "Checking /readyz..."
READY_STATUS="$(curl -fsS -o /dev/null -w "%{http_code}" "${BASE_URL}/readyz" || true)"
if [ "${READY_STATUS}" != "200" ]; then
  echo "FAIL: /readyz returned ${READY_STATUS}"
  exit 1
fi
echo "OK /readyz"

echo "Running north-star e2e smoke..."
export API_BASE_URL="${BASE_URL}"
node "${ROOT_DIR}/scripts/e2e-north-star-smoke.mjs" "${BASE_URL}"

echo "=== Smoke passed ==="
