# Local Compose vs staging

| Mode | File(s) | Audience |
|------|---------|----------|
| Local | `docker-compose.yml` | Laptop development |
| Staging (VPS) | `docker-compose.yml` + `docker-compose.staging.yml` + `.env.staging` | Design partners |

Staging soak, TLS, migrate, and smoke steps: [`../../ops/staging-soak.md`](../../ops/staging-soak.md).

Do not treat Compose as multi-region DR. Backups: [`../../ops/runbooks/backup-restore.md`](../../ops/runbooks/backup-restore.md).
