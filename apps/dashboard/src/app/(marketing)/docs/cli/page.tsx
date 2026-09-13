import type { Metadata } from 'next';
import { DocsShell } from '@/features/docs/docs-shell';
import { Prose } from '@/features/landing/components/public-page';
import { CodeBlock } from '@/components/ui/code-block';

export const metadata: Metadata = {
  title: 'CLI — JobOrc Docs',
  description: 'Essential JobOrc CLI commands for local and CI use.',
};

export default function DocsCliPage() {
  return (
    <DocsShell activeHref="/docs/cli">
      <Prose>
        <h2>CLI essentials</h2>
        <p>
          The <code>jobs</code> CLI talks to the same HTTP API as the SDK. Configure with env vars or
          a profile.
        </p>

        <h3>Environment</h3>
        <CodeBlock
          language="bash"
          code={`export JOBORC_API_KEY=jk_...
export JOBORC_PROJECT_ID=01a0...
export JOBORC_BASE_URL=https://api.your-domain.com`}
        />

        <h3>Common commands</h3>
        <CodeBlock
          language="bash"
          code={`# Enqueue a job (shape depends on your installed CLI version)
jobs jobs enqueue --type email.send --queue default --payload '{"to":"a@b.co"}'

# List recent jobs
jobs jobs list

# Inspect a job
jobs jobs get --id <job-id>`}
        />

        <p>
          Prefer the SDK inside application code. Use the CLI for ops smoke checks and one-off
          enqueues.
        </p>
      </Prose>
    </DocsShell>
  );
}
