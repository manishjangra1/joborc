import type { Metadata } from 'next';
import Link from 'next/link';
import { PublicPage, Prose } from '@/features/landing/components/public-page';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'Contact — JobOrc',
  description: 'Contact JobOrc support during private beta.',
};

export default function ContactPage() {
  return (
    <PublicPage
      header={{
        eyebrow: 'Contact',
        title: 'Get help from the team',
        description: 'Private beta support is email-first. Include org ID, project ID, and job IDs when reporting issues.',
      }}
    >
      <div className="rounded border border-border bg-surface p-5 space-y-3 mb-8">
        <p className="text-[11px] font-mono uppercase tracking-widest text-brand">Email</p>
        <a
          href="mailto:dev.jangramanish@gmail.com"
          className="text-lg font-semibold text-fg hover:text-brand transition-colors"
        >
          dev.jangramanish@gmail.com
        </a>
        <p className="text-sm text-fg-secondary">
          Typical response during business hours (UTC). Sev-1 outages: see{' '}
          <Link href="/docs/support" className="text-brand hover:underline">
            Support guide
          </Link>
          .
        </p>
        <a
          href="mailto:dev.jangramanish@gmail.com"
          className={cn(buttonVariants({ variant: 'primary', size: 'md' }), 'inline-flex')}
        >
          Write to support
        </a>
      </div>

      <Prose>
        <h2>Useful links</h2>
        <ul>
          <li>
            <Link href="/status">System status</Link>
          </li>
          <li>
            <Link href="/docs/quickstart">Quickstart</Link>
          </li>
          <li>
            <Link href="/docs/support">Support runbook for customers</Link>
          </li>
        </ul>
      </Prose>
    </PublicPage>
  );
}
