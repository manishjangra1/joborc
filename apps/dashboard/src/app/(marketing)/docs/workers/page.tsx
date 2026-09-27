import type { Metadata } from 'next';
import Link from 'next/link';
import { DocsShell } from '@/features/docs/docs-shell';
import { PUBLIC_ROUTES } from '@/config/public-routes';
import { Prose } from '@/features/landing/components/public-page';
import { CodeBlock } from '@/components/ui/code-block';

export const metadata: Metadata = {
  title: 'Workers — JobOrc Docs',
  description: 'Write JobOrc workers: handlers, heartbeats, concurrency, and graceful shutdown.',
};

export default function DocsWorkersPage() {
  return (
    <DocsShell activeHref={PUBLIC_ROUTES.docsWorkers}>
      <Prose>
        <h2>Writing workers</h2>
        <p>
          Workers are long-running processes that claim jobs, run your handlers, heartbeat leases, and
          complete or fail attempts.
        </p>

        <h3>Minimal worker</h3>
        <CodeBlock
          language="ts"
          code={`import { createJobOrc } from '@joborc/sdk';

const joborc = createJobOrc({
  apiKey: process.env.JOBORC_API_KEY!,
  projectId: process.env.JOBORC_PROJECT_ID!,
});

const worker = joborc.worker({
  queues: ['default', 'emails'],
  concurrency: 5,
  handlers: {
    'email.send': async (payload, ctx) => {
      ctx.log('sending', { to: (payload as { to: string }).to });
    },
    'invoice.pdf': async (payload, ctx) => {
      await generatePdf(payload);
      await ctx.heartbeat();
    },
  },
});

await worker.start();

process.on('SIGTERM', async () => {
  await worker.stop({ drainTimeoutMs: 30_000 });
  process.exit(0);
});`}
        />

        <h3>Job context</h3>
        <ul>
          <li>
            <code>ctx.jobId</code>, <code>queue</code>, <code>jobType</code>,{' '}
            <code>attemptNumber</code>
          </li>
          <li>
            <code>ctx.heartbeat()</code> — extend lease during long work
          </li>
          <li>
            <code>ctx.signal</code> — AbortSignal for cancellation / drain
          </li>
          <li>
            <code>ctx.log(msg, fields?)</code> — scoped logging
          </li>
        </ul>

        <h3>Handler contract</h3>
        <ul>
          <li>
            <strong>Resolve</strong> → attempt succeeds
          </li>
          <li>
            <strong>Throw</strong> → attempt fails; server retry policy decides next attempt or DLQ
          </li>
        </ul>

        <h3>At-least-once</h3>
        <p>
          Handlers must tolerate duplicates. Use DB unique constraints and provider idempotency keys.
          Prefer enqueue-time <code>idempotencyKey</code> for producer retries.
        </p>

        <h3>Replay failed / DLQ jobs</h3>
        <CodeBlock
          language="ts"
          code={`await joborc.jobs.replay(jobId, { resetAttempts: true });`}
        />

        <p>
          Related: <Link href="/docs/concepts">Concepts</Link> ·{' '}
          <Link href="/docs/quickstart">Quickstart</Link>
        </p>
      </Prose>
    </DocsShell>
  );
}
