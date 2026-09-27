import type { Metadata } from 'next';
import Link from 'next/link';
import { DocsShell } from '@/features/docs/docs-shell';
import { PUBLIC_ROUTES } from '@/config/public-routes';
import { Prose } from '@/features/landing/components/public-page';
import { CodeBlock } from '@/components/ui/code-block';

export const metadata: Metadata = {
  title: 'Quickstart — JobOrc Docs',
  description: 'From API key to your first completed job on JobOrc in about five minutes.',
};

export default function DocsQuickstartPage() {
  return (
    <DocsShell activeHref={PUBLIC_ROUTES.docsQuickstart}>
      <Prose>
        <h2>Quickstart</h2>
        <p>
          Get from zero to a processed job in about five minutes. You need a reachable JobOrc API
          (this site&apos;s API, or your own via <Link href={PUBLIC_ROUTES.docsLocalSetup}>local setup</Link>).
        </p>

        <h3>Prerequisites</h3>
        <ul>
          <li>Node.js 20+</li>
          <li>
            A <strong>project ID</strong> and API key (<code>jk_…</code>) from the console → project →
            Settings → API keys
          </li>
          <li>
            API base URL (hosted or <code>http://localhost:8080</code>)
          </li>
        </ul>

        <h3>1. Install the SDK</h3>
        <CodeBlock language="bash" code={`pnpm add @joborc/sdk\n# or: npm install @joborc/sdk`} />

        <h3>2. Configure environment</h3>
        <CodeBlock
          language="bash"
          code={`export JOBORC_API_KEY='jk_...'
export JOBORC_PROJECT_ID='your-project-uuid'
export JOBORC_BASE_URL='https://api.your-domain.com'  # local: http://localhost:8080`}
        />

        <h3>3. Enqueue a job</h3>
        <CodeBlock
          language="ts"
          code={`import { createJobOrc } from '@joborc/sdk';

const joborc = createJobOrc({
  apiKey: process.env.JOBORC_API_KEY!,
  projectId: process.env.JOBORC_PROJECT_ID!,
  baseUrl: process.env.JOBORC_BASE_URL,
});

const job = await joborc.jobs.enqueue(
  'email.send',
  { to: 'you@example.com', subject: 'Hello from JobOrc' },
  {
    queue: 'default',
    idempotencyKey: 'quickstart-welcome-1',
  },
);

console.log('Enqueued:', job.id, job.status);`}
        />

        <h3>4. Run a worker</h3>
        <p>Jobs stay queued until a worker claims them.</p>
        <CodeBlock
          language="ts"
          code={`import { createJobOrc } from '@joborc/sdk';

const joborc = createJobOrc({
  apiKey: process.env.JOBORC_API_KEY!, // or a worker-scoped key
  projectId: process.env.JOBORC_PROJECT_ID!,
  baseUrl: process.env.JOBORC_BASE_URL,
});

const worker = joborc.worker({
  queues: ['default'],
  concurrency: 2,
  handlers: {
    'email.send': async (payload, ctx) => {
      console.log(\`Sending email for job \${ctx.jobId}\`, payload);
      await ctx.heartbeat(); // optional for long work
    },
  },
});

await worker.start();

process.on('SIGINT', async () => {
  await worker.stop({ drainTimeoutMs: 15_000 });
  process.exit(0);
});`}
        />

        <h3>5. Verify in the console</h3>
        <p>
          Open the project <strong>Jobs</strong> view. You should see enqueue → running → succeeded.
          Timeline events explain each transition.
        </p>

        <h3>Troubleshooting</h3>
        <ul>
          <li>
            <code>Missing API key</code> — set <code>JOBORC_API_KEY</code> or pass <code>apiKey</code>
          </li>
          <li>
            Job stays <code>queued</code> — start a worker on the same queue name
          </li>
          <li>
            <code>401</code> — key must belong to the project; regenerate in the console if unsure
          </li>
        </ul>

        <p>
          Next: <Link href="/docs/concepts">Concepts</Link> · <Link href="/docs/workers">Workers</Link>{' '}
          · <Link href="/docs/sdk">SDK</Link>
        </p>
      </Prose>
    </DocsShell>
  );
}
