# Runbook — Postgres backup & restore (Compose / VPS)

## Backup (daily recommended on staging)

```bash
./infra/scripts/backup-postgres.sh ./backups
# copies gzipped SQL dump from container joborc-postgres
```

Store dumps off-box (object storage / another disk). Retain at least 7 daily + 4 weekly.

## Restore drill (quarterly)

1. Take a fresh backup of staging.
2. Restore into a **separate** database (default `joborc_restore`) so production/staging main DB is untouched:

```bash
./infra/scripts/restore-postgres.sh ./backups/joborc-YYYYMMDDTHHMMSSZ.sql.gz
```

3. Spot-check row counts (`identity.organizations`, `jobs.jobs`).
4. Optionally point a throwaway API process at `RESTORE_DB` and run a read-only check.
5. Drop `joborc_restore` when finished.
6. Record date + SHA + pass/fail in the staging soak log.

## Notes

- Compose volume snapshots (`docker volume`) are fine as an extra layer; SQL dumps are the portable restore path.
- Never commit dump files to git.
