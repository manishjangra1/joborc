import type { Metadata } from 'next';
import Link from 'next/link';
import { DocsShell } from '@/features/docs/docs-shell';
import { Prose } from '@/features/landing/components/public-page';
import { CodeBlock } from '@/components/ui/code-block';

export const metadata: Metadata = {
  title: 'TypeScript SDK — JobOrc Docs',
  description: 'Install and use the official JobOrc Node.js / TypeScript SDK.',
};

export default function DocsSdkPage() {
  return (
    <DocsShell activeHref="/docs/sdk">
      <Prose>
        <h2>TypeScript SDK</h2>
        <p>
          Package <code>@joborc/sdk</code> is the official thin client for enqueue and worker
          runtimes. Full examples live in the package README; this page is the public quick path.
        </p>

        <h3>Install</h3>
        <CodeBlock language="bash" code={`pnpm add @joborc/sdk`} />

        <h3>Configure</h3>
        <CodeBlock
          language="bash"
          code={`export JOBORC_API_KEY=jk_...
export JOBORC_PROJECT_ID=01a0...
export JOBORC_BASE_URL=https://api.your-domain.com   # omit for default`}
        />

        <h3>Enqueue</h3>
        <CodeBlock
          language="ts"
          code={`import { createJobOrc } from '@joborc/sdk';

const joborc = createJobOrc({
  apiKey: process.env.JOBORC_API_KEY!,
  projectId: process.env.JOBORC_PROJECT_ID!,
});

await joborc.jobs.enqueue('reports.generate', { reportId: 'r1' }, {
  queue: 'default',
  idempotencyKey: 'report-r1',
});`}
        />

        <h3>Errors</h3>
        <p>
          API failures map to typed <code>JOBORC-*</code> errors from{' '}
          <code>application/problem+json</code>. Retry only transient transport errors; treat
          validation and auth failures as non-retryable.
        </p>

        <p>
          See also <Link href="/docs/quickstart">Quickstart</Link> and{' '}
          <Link href="/docs/cli">CLI</Link>.
        </p>
      </Prose>
    </DocsShell>
  );
}
