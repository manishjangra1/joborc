import type { Metadata } from 'next';
import Link from 'next/link';
import { DocsShell } from '@/features/docs/docs-shell';
import { PUBLIC_ROUTES } from '@/config/public-routes';
import { Prose } from '@/features/landing/components/public-page';

export const metadata: Metadata = {
  title: 'Concepts — JobOrc Docs',
  description: 'Jobs, queues, leases, retries, DLQ, schedules, and tenancy explained.',
};

export default function DocsConceptsPage() {
  return (
    <DocsShell activeHref={PUBLIC_ROUTES.docsConcepts}>
      <Prose>
        <h2>Core concepts</h2>

        <h3>Job</h3>
        <p>
          A durable unit of work: <code>jobType</code> (e.g. <code>email.send</code>), JSON payload,
          queue, status, and attempt history. Statuses include{' '}
          <code>queued</code>, <code>running</code>, <code>retrying</code>, <code>succeeded</code>,{' '}
          <code>failed</code>, <code>cancelled</code>.
        </p>

        <h3>Job type</h3>
        <p>
          Application-defined string. Workers register handlers keyed by the same string — treat it as
          a contract between producers and consumers.
        </p>

        <h3>Queue</h3>
        <p>
          Named lane inside a project (<code>default</code>, <code>emails</code>,{' '}
          <code>orders-critical</code>). Controls concurrency, visibility/lease timeout, optional rate
          limit, and pause/resume.
        </p>

        <h3>Attempt</h3>
        <p>
          Each worker run is an attempt. Retries increment until <code>maxAttempts</code> is exceeded.
        </p>

        <h3>Lease &amp; heartbeat</h3>
        <p>
          Claiming a job issues a <strong>lease</strong> and visibility timeout. Call{' '}
          <code>ctx.heartbeat()</code> on long work. If the worker dies, the platform{' '}
          <strong>reclaims</strong> the job after the lease expires (at-least-once delivery).
        </p>

        <h3>Idempotency</h3>
        <p>
          Enqueue accepts an <code>Idempotency-Key</code> (SDK <code>idempotencyKey</code>, or
          auto-generated UUID). Same key + same fingerprint → safe replay. Same key + different
          payload → conflict. Use business keys for payments (<code>charge:ord_123</code>).
        </p>

        <h3>Retries &amp; DLQ</h3>
        <p>
          Job retries are <strong>server-owned</strong>. Exhausted or non-retryable failures land in
          the dead-letter list for inspection and <Link href="/docs/workers">replay</Link>.
        </p>

        <h3>Schedule</h3>
        <p>
          Cron (or one-shot) resources that enqueue jobs on a cadence. Feature-flagged with{' '}
          <code>JOBORC_FF_SCHEDULES</code> (on by default when durable schedules are enabled).
        </p>

        <h3>Organization &amp; project</h3>
        <p>
          Tenancy is <strong>organization → project</strong>. API keys are project-scoped — the key
          alone is enough for the SDK and CLI (project is inferred server-side). Never ship keys in
          browser bundles.
        </p>
      </Prose>
    </DocsShell>
  );
}
