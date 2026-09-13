import type { Metadata } from 'next';
import Link from 'next/link';
import { DocsShell } from '@/features/docs/docs-shell';
import { Prose } from '@/features/landing/components/public-page';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'Docs — JobOrc',
  description: 'Public documentation for using the JobOrc background job platform.',
};

export default function DocsOverviewPage() {
  return (
    <DocsShell activeHref="/docs">
      <Prose>
        <h2>What is JobOrc?</h2>
        <p>
          JobOrc runs <strong>background jobs</strong> for your applications. You enqueue work with an
          API key, workers claim jobs with leases and heartbeats, and the console shows every attempt,
          retry, and failure.
        </p>

        <h2>Typical path</h2>
        <ol>
          <li>
            Create an account and organization in the{' '}
            <Link href="/signup">console</Link>
          </li>
          <li>Create a project and an API key</li>
          <li>
            Install the <Link href="/docs/sdk">TypeScript SDK</Link> (or call the HTTP API)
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
          <Link href="/docs/concepts" className={cn(buttonVariants({ variant: 'secondary', size: 'md' }))}>
            Concepts
          </Link>
        </div>
      </Prose>
    </DocsShell>
  );
}
