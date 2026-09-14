# JobOrc — Production Deployment & Client Shipping Guide

> **Audience:** DevOps, Infrastructure Engineers, and Platform Architects deploying JobOrc to production clusters for client workloads.

---

## 1. Production Readiness Assessment

The JobOrc core architecture has been built to clean domain boundaries and verified against end-to-end multi-tenant workflows.

```mermaid
flowchart TD
    subgraph Client Workloads
        SDK[Client App / @joborc/sdk]
        Recv[Client Webhook Endpoint]
    end

    subgraph JobOrc Cloud / Ingress
        DNS[Cloudflare / DNS & TLS]
        Proxy[Reverse Proxy / Ingress Controller]
    end

    subgraph Core Platform Services
        API[apps/api :8080]
        Dash[apps/dashboard :3000]
        Worker[apps/worker / Scheduler]
    end

    subgraph Managed Infrastructure
        PG[(PostgreSQL 16+)]
        Redis[(Redis 7+)]
        S3[(AWS S3 / MinIO)]
        SMTP[Transactional SMTP]
    end

    SDK -->|HTTPS / API Key| DNS
    DNS --> Proxy
    Proxy -->|/v1/*| API
    Proxy -->|/*| Dash
    API --> PG
    API --> Redis
    Worker --> PG
    Worker --> Redis
    Worker -->|Heartbeat / Storage| S3
    Worker -->|Transactional Email| SMTP
    Worker -->|Signed HMAC Webhook| Recv
```

### ✅ Core Features Verified & Ready

| Module | Readiness | Capability Summary |
|---|---|---|
| **Clean Architecture** | 100% Ready | Verified zero domain leakage (`pnpm test:boundary`). |
| **Job Engine Runtime** | 100% Ready | Distributed lease locks, heartbeat keep-alives, auto-retries with exponential backoff, DLQ triage. |
| **Multi-Tenancy** | 100% Ready | Strict org/project isolation, hashed API keys (`pk_live_...`, `sk_live_...`), RBAC. |
| **Cron / Schedules** | 100% Ready | 5-field cron parsing, one-shot delayed executions, idempotent dispatchers. |
| **Transactional Webhooks** | 100% Ready | Transactional outbox pattern, HMAC-SHA256 request signing (`JobOrc-Signature`), replay timestamp tolerance. |
| **Developer SDK** | 100% Ready | Hero ergonomics (`await joborc.jobs.enqueue(...)`), full typings, automatic heartbeat context. |
| **Operator & Dev Dashboard** | 100% Ready | Real-time queue metrics, timeline explorer, worker health monitors, DLQ reprocessing UI. |

---

## 2. Pre-Flight Infrastructure Checklist

Complete these operational steps prior to opening the platform to live client workloads:

```markdown
- [ ] 1. High-Entropy Production Secrets generated in Secrets Manager / `.env`
- [ ] 2. Managed PostgreSQL 16+ deployed & schema migrations executed
- [ ] 3. Managed Redis 7+ deployed (with persistence / replication)
- [ ] 4. Transactional SMTP provider credentials configured & tested
- [ ] 5. S3-compatible Object Storage provisioned (AWS S3, Cloudflare R2, or MinIO)
- [ ] 6. TLS / HTTPS & DNS Reverse Proxy configured (API & Dashboard)
- [ ] 7. `@joborc/sdk` published to npm registry
- [ ] 8. Smoke verification passed (`pnpm test:smoke`)
```

---

## 3. Environment Variables & Cryptographic Secrets

Generate high-entropy cryptographic keys (minimum 32 bytes hex/base64).

```bash
# Generate 64-char hex secret:
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### Production `.env` Specification

```env
# Node Environment
NODE_ENV=production
JOBORC_ENV=production
PORT=8080

# Database & Cache (Managed Instances)
DATABASE_URL=postgresql://joborc_user:PROD_SECURE_PASSWORD@prod-postgres-host:5432/joborc?sslmode=require
REDIS_URL=rediss://:PROD_REDIS_PASSWORD@prod-redis-host:6379

# Platform Cryptographic Keys
JOBORC_PEPPER_SECRET=64_HEX_CHARACTERS_FOR_PASSWORD_PEPPER
JOBORC_SECRETS_KEK=64_HEX_CHARACTERS_FOR_WEBHOOK_SECRET_ENCRYPTION_AT_REST
JOBORC_LEASE_SECRET=64_HEX_CHARACTERS_FOR_WORKER_LEASE_SIGNING
JOBORC_OPERATOR_TOKEN=HIGH_ENTROPY_ADMIN_TOKEN

# Transactional Email (Postmark, SendGrid, Resend, or AWS SES)
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=apikey
SMTP_PASSWORD="SG.your_quoted_api_key_here"
SMTP_FROM="JobOrc Platform <support@yourdomain.com>"

# Object Storage (S3 / Cloudflare R2)
S3_ENDPOINT=https://s3.us-east-1.amazonaws.com
S3_REGION=us-east-1
S3_BUCKET=joborc-production-payloads
S3_ACCESS_KEY_ID=YOUR_AWS_KEY_ID
S3_SECRET_ACCESS_KEY=YOUR_AWS_SECRET_ACCESS_KEY

# Public Domains
API_BASE_URL=https://api.yourdomain.com
NEXT_PUBLIC_API_URL=https://api.yourdomain.com
NEXT_PUBLIC_APP_URL=https://app.yourdomain.com
```

---

## 4. Managed Database & Migrations

1. Ensure the PostgreSQL user has `CREATE TABLE`, `CREATE INDEX`, and schema migration privileges.
2. Run database migrations from the monorepo root:

```bash
# Execute forward schema migrations
pnpm --filter @joborc/db-migrations migrate:up
```

3. Configure connection pooling (e.g. PgBouncer or Supabase Transaction Pooler) for high-concurrency API instances.

---

## 5. Domain Ingress & Reverse Proxy Setup

Set up a TLS reverse proxy (Nginx, Caddy, AWS ALB, or Cloudflare Ingress):

### Route Mapping
- `https://api.yourdomain.com` ➔ `apps/api` (Container Port `8080`)
- `https://app.yourdomain.com` ➔ `apps/dashboard` (Container Port `3000`)

### Nginx Example Configuration

```nginx
# API Ingress
server {
    server_name api.yourdomain.com;
    listen 443 ssl http2;
    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto https;
    }
}

# Dashboard Ingress
server {
    server_name app.yourdomain.com;
    listen 443 ssl http2;
    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto https;
    }
}
```

---

## 6. Publishing the SDK (`@joborc/sdk`)

To allow client developers to install `@joborc/sdk` in their external applications:

1. Log into your npm account or private registry:
   ```bash
   npm login
   ```
2. Build and publish from the `packages/sdk` directory:
   ```bash
   pnpm --filter @joborc/sdk build
   pnpm --filter @joborc/sdk publish --access public
   ```

---

## 7. Client Developer Onboarding

Client developers can integrate in under 2 minutes:

### 1. Installation
```bash
npm install @joborc/sdk
```

### 2. Client Initialization & Enqueue
```typescript
import { JobOrc } from '@joborc/sdk';

const joborc = new JobOrc({
  apiKey: process.env.JOBORC_API_KEY!,
  projectId: process.env.JOBORC_PROJECT_ID!,
  baseUrl: 'https://api.yourdomain.com',
});

// Enqueue background work
const job = await joborc.jobs.enqueue({
  queueName: 'orders-critical',
  name: 'order.confirmation',
  payload: {
    orderId: 'ord_1001',
    customerEmail: 'customer@example.com',
    amount: 149.99,
  },
  priority: 10,
});
console.log(`Enqueued job ID: ${job.id}`);
```

### 3. Webhook Receiver Signature Verification
```typescript
import { verifyWebhookSignature } from '@joborc/sdk/webhooks';

app.post('/api/webhooks/joborc', express.raw({ type: 'application/json' }), (req, res) => {
  const signature = req.headers['joborc-signature'];
  const timestamp = req.headers['joborc-timestamp'];

  const isValid = verifyWebhookSignature({
    payload: req.body.toString('utf8'),
    signatureHeader: signature,
    timestampHeader: timestamp,
    secret: process.env.JOBORC_WEBHOOK_SECRET!,
    toleranceSeconds: 300,
  });

  if (!isValid) return res.status(401).send('Invalid signature');

  const event = JSON.parse(req.body.toString('utf8'));
  console.log(`Received verified event: ${event.eventType} for job ${event.jobId}`);
  res.status(200).json({ received: true });
});
```

---

## 8. Verification & Smoke Testing

Run the automated smoke test against your live production or staging URL:

```bash
node scripts/e2e-north-star-smoke.mjs https://api.yourdomain.com
```

This verifies:
1. User Registration & Org/Project provisioning
2. API Key Generation & Scope Validation
3. Queue Registration & Dynamic Discovery
4. Job Enqueue, Claim, Lease Locking, Heartbeat, and Completion
5. Timeline State Audit
6. Unauthorized Operator Token Access Rejection
