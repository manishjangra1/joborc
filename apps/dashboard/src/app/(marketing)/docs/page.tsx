import type { Metadata } from 'next';
import Link from 'next/link';
import { DocsShell } from '@/features/docs/docs-shell';
import { Prose } from '@/features/landing/components/public-page';
import { buttonVariants } from '@/components/ui/button';
import { CodeBlock } from '@/components/ui/code-block';
import { cn } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'Docs — JobOrc',
  description:
    'JobOrc public documentation: setup, SDK, workers, CLI, HTTP API, and webhooks.',
};

export default function DocsOverviewPage() {
  return (
    <DocsShell activeHref="/docs">
      <Prose>
        <h2>What is JobOrc?</h2>
        <p>
          JobOrc is a developer-first <strong>background job platform</strong>. You enqueue work;
          the platform schedules it, runs it on workers, retries failures, and gives you a console
          to observe everything.
        </p>

        <CodeBlock
          language="ts"
          code={`await joborc.jobs.enqueue('email.send', { to: 'user@example.com' });`}
        />

        <h2>What you get</h2>
        <ul>
          <li>
            <strong>Durable enqueue</strong> — jobs survive crashes; Postgres is the system of record
          </li>
          <li>
            <strong>Queues</strong> — isolate workloads with concurrency and rate limits
          </li>
          <li>
            <strong>Workers</strong> — claim, heartbeat, complete / fail from your app process
          </li>
          <li>
            <strong>Retries &amp; DLQ</strong> — server-owned retry policy; replay dead letters
          </li>
          <li>
            <strong>Delay &amp; schedules</strong> — run later or on cron
          </li>
          <li>
            <strong>Webhooks</strong> — HMAC-signed callbacks to your HTTPS endpoints
          </li>
          <li>
            <strong>SDK + CLI + console</strong> — integrate and operate without raw Redis
          </li>
        </ul>

        <h2>How the pieces fit</h2>
        <CodeBlock
          language="text"
          code={`Your app (SDK / REST)
        │
        ▼
   JobOrc API (/v1)
        ├── PostgreSQL   (source of truth)
        ├── Redis        (hot queues / presence)
        └── S3 / MinIO   (large payloads)

Your worker process (SDK worker)
        │
        ▼
   claim → heartbeat → complete / fail`}
        />

        <h2>Typical path</h2>
        <ol>
          <li>
            Create an account in the <Link href="/signup">console</Link>
          </li>
          <li>Create an organization, project, and API key (<code>jk_…</code>)</li>
          <li>
            Install the <Link href="/docs/sdk">TypeScript SDK</Link>
          </li>
          <li>
            Follow the <Link href="/docs/quickstart">Quickstart</Link> to enqueue and complete a job
          </li>
        </ol>

        <h2>Start here</h2>
        <div className="not-prose flex flex-wrap gap-3 pt-2">
          <Link href="/docs/quickstart" className={cn(buttonVariants({ variant: 'primary', size: 'md' }))}>
            Quickstart
          </Link>
          <Link href="/docs/local-setup" className={cn(buttonVariants({ variant: 'secondary', size: 'md' }))}>
            Local setup
          </Link>
          <Link href="/docs/concepts" className={cn(buttonVariants({ variant: 'secondary', size: 'md' }))}>
            Concepts
          </Link>
        </div>
      </Prose>
    </DocsShell>
  );
}
