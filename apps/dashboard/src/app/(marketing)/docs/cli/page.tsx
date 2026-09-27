import type { Metadata } from 'next';
import Link from 'next/link';
import { DocsShell } from '@/features/docs/docs-shell';
import { PUBLIC_ROUTES } from '@/config/public-routes';
import { Prose } from '@/features/landing/components/public-page';
import { CodeBlock } from '@/components/ui/code-block';

export const metadata: Metadata = {
  title: 'CLI — JobOrc Docs',
  description: 'JobOrc CLI (jobs / joborc): auth, enqueue, queues, keys, and schedules.',
};

export default function DocsCliPage() {
  return (
    <DocsShell activeHref={PUBLIC_ROUTES.docsCli}>
      <Prose>
        <h2>CLI</h2>
        <p>
          Binary name <code>jobs</code> (alias <code>joborc</code>). Thin client over the same{' '}
          <code>/v1</code> API as the SDK.
        </p>

        <h3>Environment</h3>
        <CodeBlock
          language="bash"
          code={`export JOBORC_API_KEY=jk_...
export JOBORC_PROJECT_ID=...
export JOBORC_BASE_URL=https://api.your-domain.com
export CI=true   # non-interactive`}
        />

        <h3>Global flags</h3>
        <ul>
          <li>
            <code>--json</code> — machine stdout
          </li>
          <li>
            <code>--project</code> / <code>--org</code> — context
          </li>
          <li>
            <code>--yes</code> — skip confirm
          </li>
          <li>
            <code>--base-url</code> / <code>--api-key</code> — override env
          </li>
        </ul>

        <h3>Common commands</h3>
        <CodeBlock
          language="bash"
          code={`jobs login --api-key "$JOBORC_API_KEY"
jobs whoami

jobs jobs enqueue email.send --payload '{"to":"a@b.com"}' --queue emails \\
  --idempotency-key welcome:1

jobs jobs list --status queued --json
jobs jobs get <jobId>
jobs jobs cancel <jobId> --yes
jobs jobs replay <jobId> --yes

jobs queues list
jobs queues create emails
jobs keys list
jobs workers list
jobs schedules list`}
        />

        <h3>Exit codes (selected)</h3>
        <ul>
          <li>
            <code>0</code> success · <code>3</code> auth · <code>4</code> not found ·{' '}
            <code>6</code> rate limit
          </li>
          <li>
            <code>15</code> feature deferred / unavailable (e.g. schedules FF off)
          </li>
        </ul>

        <p>
          Prefer the <Link href="/docs/sdk">SDK</Link> inside application code. Use the CLI for ops
          and CI smoke checks.
        </p>
      </Prose>
    </DocsShell>
  );
}
