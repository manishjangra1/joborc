import type { Metadata } from 'next';
import Link from 'next/link';
import { DocsShell } from '@/features/docs/docs-shell';
import { Prose } from '@/features/landing/components/public-page';
import { CodeBlock } from '@/components/ui/code-block';

export const metadata: Metadata = {
  title: 'Quickstart — JobOrc Docs',
  description: 'From signup to your first completed job on JobOrc.',
};

export default function DocsQuickstartPage() {
  return (
    <DocsShell activeHref="/docs/quickstart">
      <Prose>
        <h2>Quickstart</h2>
        <p>
          Goal: create a project, enqueue a job, claim it with a worker key, and mark it complete.
          You need the dashboard and API reachable (local Compose or staging).
        </p>

        <h3>1. Sign up and create a project</h3>
        <ol>
          <li>
            Open <Link href="/signup">Sign up</Link> and create an account
          </li>
          <li>Create an organization and a project in the console</li>
          <li>
            Copy your <strong>Project ID</strong> (you will set <code>JOBORC_PROJECT_ID</code>)
          </li>
        </ol>

        <h3>2. Create API keys</h3>
        <p>
          In the project, create two keys when possible: one for <strong>enqueue</strong> and one with
          worker scopes for <strong>claim / heartbeat / complete</strong>. Store them in env vars —
          never in the browser.
        </p>

        <h3>3. Install the SDK</h3>
        <CodeBlock language="bash" code={`pnpm add @joborc/sdk`} />

        <h3>4. Enqueue a job</h3>
        <CodeBlock
          language="ts"
          code={`import { createJobOrc } from '@joborc/sdk';

const joborc = createJobOrc({
  apiKey: process.env.JOBORC_API_KEY!,
  projectId: process.env.JOBORC_PROJECT_ID!,
  baseUrl: process.env.JOBORC_BASE_URL, // e.g. https://api.example.com
});

const job = await joborc.jobs.enqueue(
  'email.send',
  { to: 'you@example.com', subject: 'Hello' },
  { queue: 'default', idempotencyKey: 'hello-1' },
);

console.log(job.id, job.status);`}
        />

        <h3>5. Run a worker</h3>
        <CodeBlock
          language="ts"
          code={`import { createJobOrc } from '@joborc/sdk';

const joborc = createJobOrc({
  apiKey: process.env.JOBORC_WORKER_KEY!,
  projectId: process.env.JOBORC_PROJECT_ID!,
  baseUrl: process.env.JOBORC_BASE_URL,
});

const worker = joborc.worker({
  queues: ['default'],
  concurrency: 2,
  handlers: {
    'email.send': async (payload, ctx) => {
      console.log('job', ctx.jobId, payload);
    },
  },
});

await worker.start();`}
        />

        <h3>6. Verify in the console</h3>
        <p>
          Open the project Jobs view. You should see enqueue → running → succeeded (or retrying on
          failure). Timeline events explain each transition.
        </p>

        <p>
          Next: <Link href="/docs/concepts">Concepts</Link> · <Link href="/docs/sdk">SDK</Link>
        </p>
      </Prose>
    </DocsShell>
  );
}
