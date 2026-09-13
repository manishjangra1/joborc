import type { Metadata } from 'next';
import { DocsShell } from '@/features/docs/docs-shell';
import { Prose } from '@/features/landing/components/public-page';

export const metadata: Metadata = {
  title: 'Concepts — JobOrc Docs',
  description: 'Jobs, queues, leases, retries, and dead-letter queues explained simply.',
};

export default function DocsConceptsPage() {
  return (
    <DocsShell activeHref="/docs/concepts">
      <Prose>
        <h2>Core concepts</h2>

        <h3>Job</h3>
        <p>
          A durable unit of work: type (e.g. <code>email.send</code>), payload, queue, status, and
          attempt history. Jobs survive process restarts because Postgres is the system of record.
        </p>

        <h3>Queue</h3>
        <p>
          A named partition inside a project (e.g. <code>default</code>, <code>emails</code>). Queues
          carry concurrency limits and visibility timeout for worker leases.
        </p>

        <h3>Lease &amp; heartbeat</h3>
        <p>
          When a worker claims a job, it holds a <strong>lease</strong> (fenced lock). Heartbeats
          extend the lease. If heartbeats stop, the platform <strong>reclaims</strong> the job so
          another worker can run it (at-least-once delivery).
        </p>

        <h3>Retries &amp; DLQ</h3>
        <p>
          Failed attempts follow a retry policy (backoff + max attempts). When retries are exhausted,
          the job can be dead-lettered for inspection in the console.
        </p>

        <h3>Organization &amp; project</h3>
        <p>
          Tenancy is <strong>organization → project</strong>. API keys and jobs are scoped to a
          project. Your app sets <code>JOBORC_PROJECT_ID</code>; the platform worker does not need a
          single customer&apos;s IDs — it operates across tenants.
        </p>
      </Prose>
    </DocsShell>
  );
}
