# Runbook — support & public status

## Support channel (beta)

- Primary: `support@joborc.dev` (or the address published on `/contact`)
- Customers should include org ID, project ID, job IDs, and UTC time

### Severity

| Sev | Meaning | Action |
|-----|---------|--------|
| 1 | Platform down or suspected cross-tenant issue | Page on-call; update `/status`; email partners if prolonged |
| 2 | Major feature broken for a tenant | Investigate; update status if multi-tenant impact |
| 3 | Questions / minor bugs | Best-effort email |

## Updating `/status`

Edit [`apps/dashboard/src/config/public-status.ts`](../../apps/dashboard/src/config/public-status.ts):

1. Set `overall` and affected `components[].status`
2. Set `updatedAt` to current UTC ISO time
3. Adjust `summary`
4. Redeploy **dashboard** (or rebuild image)

Footer pulse on the marketing site reads the same config.

## External uptime

Configure a monitor against `https://api.<domain>/readyz`. Do not rely solely on the marketing `/status` page for automated alerting.
