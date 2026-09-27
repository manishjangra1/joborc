import type { Metadata } from 'next';
import Link from 'next/link';
import { DocsShell } from '@/features/docs/docs-shell';
import { PUBLIC_ROUTES } from '@/config/public-routes';
import { Prose } from '@/features/landing/components/public-page';
import { CodeBlock } from '@/components/ui/code-block';

export const metadata: Metadata = {
  title: 'HTTP API — JobOrc Docs',
  description: 'JobOrc REST /v1 overview: authentication, jobs, queues, workers, and schedules.',
};

export default function DocsApiPage() {
  return (
    <DocsShell activeHref={PUBLIC_ROUTES.docsApi}>
      <Prose>
        <h2>HTTP API overview</h2>
        <p>
          Public API lives under <code>/v1</code>. The Node SDK is a thin client over these routes.
          Prefer the SDK unless you are building a non-Node client.
        </p>

        <h3>Base URL &amp; health</h3>
        <ul>
          <li>
            Local: <code>http://localhost:8080</code>
          </li>
          <li>
            Health: <code>GET /healthz</code>
          </li>
          <li>
            Public catalog: <code>GET /v1/pricing/catalog</code>
          </li>
        </ul>

        <h3>Authentication</h3>
        <CodeBlock language="http" code={`Authorization: Bearer jk_...`} />
        <ul>
          <li>
            API key <code>jk_…</code> — machines / SDK / CLI
          </li>
          <li>
            Session <code>jsess_…</code> or cookie — dashboard humans
          </li>
        </ul>

        <h3>Jobs</h3>
        <CodeBlock
          language="http"
          code={`POST /v1/projects/{projectId}/jobs
Authorization: Bearer jk_...
Idempotency-Key: charge:ord_123
Content-Type: application/json

{
  "jobType": "billing.charge",
  "payload": { "orderId": "ord_123" },
  "queue": "payments"
}`}
        />
        <ul>
          <li>
            <code>GET .../jobs</code> · <code>{'GET .../jobs/{id}'}</code>
          </li>
          <li>
            <code>{'POST .../jobs/{id}/cancel'}</code> · <code>{'POST .../jobs/{id}/replay'}</code>
          </li>
          <li>
            <code>{'GET .../jobs/{id}/timeline'}</code> · <code>{'GET .../jobs/{id}/logs'}</code>
          </li>
          <li>
            <code>GET .../dead-letter-jobs</code>
          </li>
        </ul>

        <h3>Queues</h3>
        <p>
          <code>{'POST/GET/PATCH /v1/projects/{projectId}/queues'}</code> — concurrency, visibility,
          rate limit, pause.
        </p>

        <h3>Worker protocol</h3>
        <ul>
          <li>
            <code>POST .../worker/claim</code>
          </li>
          <li>
            <code>POST .../worker/heartbeat</code>
          </li>
          <li>
            <code>POST .../worker/complete</code> · <code>.../fail</code>
          </li>
          <li>
            <code>GET .../workers</code>
          </li>
        </ul>
        <p>
          Prefer <Link href="/docs/workers">joborc.worker()</Link> instead of calling these by hand.
        </p>

        <h3>Schedules</h3>
        <p>
          <code>{'/v1/projects/{projectId}/schedules'}</code> (+ pause/resume/runs). Requires schedules
          feature flag on the server.
        </p>

        <h3>Errors</h3>
        <p>
          Responses use <code>application/problem+json</code> with stable <code>JOBORC-*</code> codes.
        </p>
      </Prose>
    </DocsShell>
  );
}
