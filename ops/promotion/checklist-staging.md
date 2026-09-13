# Checklist — promote staging to design partners

Use after a successful [`../staging-soak.md`](../staging-soak.md) run.

- [ ] DNS + TLS valid for `app.*` and `api.*` (no certificate warnings)
- [ ] Migrations applied; `pg_dump` backup taken ([`../runbooks/backup-restore.md`](../runbooks/backup-restore.md))
- [ ] `./infra/scripts/smoke-enqueue.sh https://api.<domain> staging` passed
- [ ] Signup email / magic-link delivered via configured SMTP
- [ ] Paddle sandbox webhook reaches `https://api.<domain>/v1/webhooks/paddle` (if billing demo)
- [ ] `/terms`, `/privacy`, `/docs/quickstart`, `/status` reachable on app host
- [ ] Support mailbox monitored (`support@…`) and status runbook reviewed
- [ ] Partners given: app URL, that billing is sandbox, beta Terms apply
- [ ] Legal copy is developer-draft (not counsel-certified) — acknowledged

Signer: ______________  Date: ______________
