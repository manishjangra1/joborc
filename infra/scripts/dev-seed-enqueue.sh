#!/usr/bin/env bash
# Dev-only: enqueue N demo jobs so Jobs/Queues list UIs show real rows.
# Not for CI production canaries — see smoke-enqueue.sh for health probes.
# Usage: see docs/05-frontend/local-operate-smoke.md

set -euo pipefail

API_URL="${JOBINN_API_URL:-http://localhost:8080}"
API_KEY="${JOBINN_API_KEY:-}"
ORG_ID="${JOBINN_ORG_ID:-}"
PROJECT_ID="${JOBINN_PROJECT_ID:-}"
QUEUE="${JOBINN_QUEUE:-default}"
JOB_TYPE="${JOBINN_JOB_TYPE:-demo.ping}"
COUNT="${SEED_COUNT:-5}"

if [[ -z "${API_KEY}" || -z "${ORG_ID}" || -z "${PROJECT_ID}" ]]; then
  echo "Required env: JOBINN_API_KEY, JOBINN_ORG_ID, JOBINN_PROJECT_ID"
  echo "Optional: JOBINN_API_URL, JOBINN_QUEUE, JOBINN_JOB_TYPE, SEED_COUNT"
  exit 1
fi

BASE="${API_URL%/}/v1/organizations/${ORG_ID}/projects/${PROJECT_ID}"

echo "=== Dev seed enqueue (${COUNT} jobs) ==="
echo "API: ${API_URL}"
echo "Org/Project: ${ORG_ID} / ${PROJECT_ID}"
echo "Queue/type: ${QUEUE} / ${JOB_TYPE}"

# Best-effort create queue (ignore conflict)
curl -sS -o /tmp/jobinn-seed-queue.json -w "\nHTTP %{http_code}\n" \
  -X POST "${BASE}/queues" \
  -H "Authorization: Bearer ${API_KEY}" \
  -H "Content-Type: application/json" \
  -H "x-organization-id: ${ORG_ID}" \
  -H "x-project-id: ${PROJECT_ID}" \
  -d "{\"name\":\"${QUEUE}\",\"concurrencyLimit\":5,\"defaultPriority\":0}" \
  || true

for i in $(seq 1 "${COUNT}"); do
  IDEMPOTENCY_KEY="dev-seed-$(date +%s)-${i}-$$"
  BODY=$(printf '{"queue":"%s","jobType":"%s","payload":{"seed":true,"n":%s}}' "${QUEUE}" "${JOB_TYPE}" "${i}")
  echo "--- Enqueue #${i} (Idempotency-Key: ${IDEMPOTENCY_KEY})"
  curl -sS -w "\nHTTP %{http_code}\n" \
    -X POST "${BASE}/jobs" \
    -H "Authorization: Bearer ${API_KEY}" \
    -H "Content-Type: application/json" \
    -H "Idempotency-Key: ${IDEMPOTENCY_KEY}" \
    -H "x-organization-id: ${ORG_ID}" \
    -H "x-project-id: ${PROJECT_ID}" \
    -d "${BODY}"
done

echo "=== Done. Refresh Jobs / Queues in the dashboard. ==="
