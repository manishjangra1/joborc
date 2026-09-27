import type { Metadata } from 'next';
import Link from 'next/link';
import { DocsShell } from '@/features/docs/docs-shell';
import { Prose } from '@/features/landing/components/public-page';
import { buttonVariants } from '@/components/ui/button';
import { CodeBlock } from '@/components/ui/code-block';
import { PUBLIC_DOCS_NAV } from '@/config/public-docs';
import { PUBLIC_ROUTES } from '@/config/public-routes';
import { cn } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'Docs — JobOrc',
  description:
    'JobOrc documentation: quickstart, concepts, TypeScript SDK, workers, CLI, HTTP API, and webhooks.',
};

const START_PATHS = [
  PUBLIC_DOCS_NAV.find((i) => i.href === PUBLIC_ROUTES.docsQuickstart)!,
  PUBLIC_DOCS_NAV.find((i) => i.href === PUBLIC_ROUTES.docsConcepts)!,
  PUBLIC_DOCS_NAV.find((i) => i.href === PUBLIC_ROUTES.docsSdk)!,
  PUBLIC_DOCS_NAV.find((i) => i.href === PUBLIC_ROUTES.docsApi)!,
];

export default function DocsOverviewPage() {
  return (
    <DocsShell
      activeHref={PUBLIC_ROUTES.docs}
      title="Documentation"
      description="Guides for integrating JobOrc — enqueue, run workers, and observe jobs."
    >
      <Prose>
        <p>
          JobOrc is a <strong>background job platform</strong>. You enqueue work; the platform
          schedules it, runs it on workers, retries failures, and gives you a console to observe
          every attempt.
        </p>
      </Prose>

      <CodeBlock
        language="ts"
        filename="enqueue.ts"
        code={`await joborc.jobs.enqueue('email.send', { to: 'user@example.com' });`}
        showLineNumbers={false}
      />

      <Prose>
        <h2>Start here</h2>
      </Prose>

      <div className="mt-3 flex flex-wrap gap-3">
        <Link
          href={PUBLIC_ROUTES.docsQuickstart}
          className={cn(buttonVariants({ variant: 'primary', size: 'md' }))}
        >
          Quickstart
        </Link>
        <Link
          href={PUBLIC_ROUTES.docsLocalSetup}
          className={cn(buttonVariants({ variant: 'secondary', size: 'md' }))}
        >
          Local setup
        </Link>
      </div>

      <Prose>
        <h2>Enqueue your first job</h2>
        <ol>
          <li>
            Create an account in the <Link href={PUBLIC_ROUTES.signup}>console</Link>
          </li>
          <li>Create an organization, project, and API key</li>
          <li>
            Install the <Link href={PUBLIC_ROUTES.docsSdk}>TypeScript SDK</Link>
          </li>
          <li>
            Follow the <Link href={PUBLIC_ROUTES.docsQuickstart}>Quickstart</Link>
          </li>
        </ol>

        <h2>Browse by topic</h2>
      </Prose>

      <ul className="mt-4 grid grid-cols-1 gap-px border border-border bg-border sm:grid-cols-2">
        {START_PATHS.map((item) => (
          <li key={item.href} className="bg-surface">
            <Link
              href={item.href}
              className="block p-4 transition-colors hover:bg-surface-elevated"
            >
              <p className="font-mono text-xs font-semibold text-fg">{item.title}</p>
              <p className="mt-1 text-xs text-fg-secondary">{item.description}</p>
            </Link>
          </li>
        ))}
      </ul>

      <Prose className="mt-8">
        <h2>How the pieces fit</h2>
      </Prose>

      <CodeBlock
        language="text"
        filename="architecture.txt"
        showLineNumbers={false}
        code={`Your app (SDK / REST)
        │
        ▼
   JobOrc API (/v1)
        ├── PostgreSQL   (source of truth)
        ├── Redis        (hot queues / presence)
        └── Object store  (large payloads)

Your worker process
        │
        ▼
   claim → heartbeat → complete / fail`}
      />
    </DocsShell>
  );
}
