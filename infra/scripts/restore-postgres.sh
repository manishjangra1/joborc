#!/usr/bin/env bash
# Restore a gzipped pg_dump into a target database (destructive to target DB).
# Usage:
#   ./infra/scripts/restore-postgres.sh ./backups/joborc-YYYYMMDD.sql.gz
# Optional env:
#   POSTGRES_CONTAINER POSTGRES_USER POSTGRES_DB RESTORE_DB (default: joborc_restore)

set -euo pipefail

DUMP="${1:-}"
if [ -z "${DUMP}" ] || [ ! -f "${DUMP}" ]; then
  echo "Usage: $0 <dump.sql.gz>"
  exit 1
fi

CONTAINER="${POSTGRES_CONTAINER:-joborc-postgres}"
USER_NAME="${POSTGRES_USER:-joborc}"
MAIN_DB="${POSTGRES_DB:-joborc}"
RESTORE_DB="${RESTORE_DB:-joborc_restore}"

echo "Restoring ${DUMP} into database ${RESTORE_DB} on ${CONTAINER}"
echo "WARNING: drops and recreates ${RESTORE_DB}"

docker exec -i "${CONTAINER}" psql -U "${USER_NAME}" -d postgres -v ON_ERROR_STOP=1 <<SQL
SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = '${RESTORE_DB}' AND pid <> pg_backend_pid();
DROP DATABASE IF EXISTS ${RESTORE_DB};
CREATE DATABASE ${RESTORE_DB} OWNER ${USER_NAME};
SQL

gunzip -c "${DUMP}" | docker exec -i "${CONTAINER}" psql -U "${USER_NAME}" -d "${RESTORE_DB}" -v ON_ERROR_STOP=1

echo "OK restored into ${RESTORE_DB} (main DB ${MAIN_DB} untouched)"
echo "Next: point a temporary API at this DB or run verification queries, then drop ${RESTORE_DB}."
