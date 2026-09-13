#!/usr/bin/env bash
# Backup Postgres from the joborc-postgres Compose container.
# Usage:
#   ./infra/scripts/backup-postgres.sh [output-dir]
# Env: POSTGRES_USER POSTGRES_DB (defaults match compose)

set -euo pipefail

OUT_DIR="${1:-./backups}"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
USER_NAME="${POSTGRES_USER:-joborc}"
DB_NAME="${POSTGRES_DB:-joborc}"
CONTAINER="${POSTGRES_CONTAINER:-joborc-postgres}"
FILE="${OUT_DIR}/joborc-${STAMP}.sql.gz"

mkdir -p "${OUT_DIR}"

echo "Dumping ${DB_NAME} from ${CONTAINER} → ${FILE}"
docker exec -t "${CONTAINER}" pg_dump -U "${USER_NAME}" -d "${DB_NAME}" --no-owner --no-acl \
  | gzip -c > "${FILE}"

echo "OK ${FILE} ($(wc -c < "${FILE}") bytes)"
