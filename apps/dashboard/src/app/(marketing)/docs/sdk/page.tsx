import type { Metadata } from 'next';
import Link from 'next/link';
import { DocsShell } from '@/features/docs/docs-shell';
import { PUBLIC_ROUTES } from '@/config/public-routes';
import { Prose } from '@/features/landing/components/public-page';
import { CodeBlock } from '@/components/ui/code-block';

export const metadata: Metadata = {
  title: 'TypeScript SDK — JobOrc Docs',
  description: 'Install and use @joborc/sdk: enqueue, queues, schedules, workers, and errors.',
};

export default function DocsSdkPage() {
  return (
    <DocsShell activeHref={PUBLIC_ROUTES.docsSdk}>
      <Prose>
        <h2>TypeScript SDK</h2>
        <p>
          Package <code>@joborc/sdk</code> is the official Node.js / TypeScript client. It speaks
          HTTP to <code>/v1</code> only — no direct Postgres or Redis.
        </p>

        <h3>Install</h3>
        <CodeBlock language="bash" code={`pnpm add @joborc/sdk`} />

        <h3>Create a client</h3>
        <CodeBlock
          language="ts"
          code={`import { createJobOrc } from '@joborc/sdk';

const joborc = createJobOrc({
  apiKey: process.env.JOBORC_API_KEY!,
});`}
        />

        <h3>Namespaces</h3>
        <ul>
          <li>
            <code>joborc.jobs</code> — enqueue, get, list, cancel, replay
          </li>
          <li>
            <code>joborc.queues</code> — create, list, get, update
          </li>
          <li>
            <code>joborc.schedules</code> — cron CRUD, pause, resume
          </li>
          <li>
            <code>joborc.worker(config)</code> — high-level worker runtime
          </li>
        </ul>

        <h3>Enqueue options</h3>
        <CodeBlock
          language="ts"
          code={`await joborc.jobs.enqueue('billing.charge', { orderId: '42' }, {
  queue: 'payments',
  delaySeconds: 60,          // XOR with runAt
  priority: 10,
  maxAttempts: 5,
  idempotencyKey: 'charge:42',
});`}
        />

        <h3>Configuration env</h3>
        <ul>
          <li>
            <code>JOBORC_API_KEY</code> — required (project is inferred from the key)
          </li>
          <li>
            <code>JOBORC_BASE_URL</code> — optional (defaults to hosted API; set for local/self-host)
          </li>
          <li>
            <code>JOBORC_PROJECT_ID</code> — optional override (uses nested paths when set)
          </li>
        </ul>
        <p>
          Localhost <code>http://</code> is allowed. Non-localhost HTTP requires{' '}
          <code>allowInsecureHttp: true</code> (dev only).
        </p>

        <h3>Errors</h3>
        <CodeBlock
          language="ts"
          code={`import {
  JobOrcRateLimitError,
  JobOrcConflictError,
  JobOrcValidationError,
} from '@joborc/sdk/errors';

try {
  await joborc.jobs.enqueue('billing.charge', { orderId: '42' });
} catch (err) {
  if (err instanceof JobOrcRateLimitError) {
    console.warn('Retry after', err.retryAfterSeconds);
  } else if (err instanceof JobOrcConflictError) {
    console.error(err.code, err.message);
  } else if (err instanceof JobOrcValidationError) {
    console.error(err.fieldErrors);
  } else {
    throw err;
  }
}`}
        />

        <h3>Subpath exports</h3>
        <ul>
          <li>
            <code>@joborc/sdk</code>
          </li>
          <li>
            <code>@joborc/sdk/worker</code>
          </li>
          <li>
            <code>@joborc/sdk/errors</code>
          </li>
          <li>
            <code>@joborc/sdk/webhooks</code>
          </li>
        </ul>

        <p>
          See <Link href="/docs/quickstart">Quickstart</Link>,{' '}
          <Link href="/docs/workers">Workers</Link>, and <Link href="/docs/webhooks">Webhooks</Link>.
        </p>
      </Prose>
    </DocsShell>
  );
}
