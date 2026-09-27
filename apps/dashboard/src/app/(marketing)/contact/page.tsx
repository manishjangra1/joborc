import type { Metadata } from 'next';
import Link from 'next/link';
import { PublicPage, Prose } from '@/features/landing/components/public-page';
import { buttonVariants } from '@/components/ui/button';
import { PUBLIC_EXTERNAL, PUBLIC_ROUTES, PUBLIC_SITE } from '@/config/public-routes';
import { cn } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'Contact',
  description: 'Contact JobOrc support during private beta.',
  openGraph: {
    title: 'Contact — JobOrc',
    description: 'Email-first support during private beta.',
    url: `${PUBLIC_SITE.origin}/contact`,
    siteName: PUBLIC_SITE.siteName,
    type: 'website',
  },
};

export default function ContactPage() {
  return (
    <PublicPage
      header={{
        eyebrow: 'Contact',
        title: 'Email the team.',
        description:
          'Private beta support is email-first. Include org ID, project ID, and job IDs when reporting issues.',
      }}
    >
      <div className="mb-8 space-y-4 border border-border bg-surface p-5 sm:p-6">
        <p className="font-mono text-[11px] uppercase tracking-wider text-brand">Email</p>
        <a
          href={PUBLIC_EXTERNAL.supportEmail}
          className="block text-lg font-semibold text-fg transition-colors hover:text-brand"
        >
          {PUBLIC_EXTERNAL.supportEmailAddress}
        </a>
        <p className="text-sm text-fg-secondary">
          Typical response during business hours (UTC). For outages, see the{' '}
          <Link href={PUBLIC_ROUTES.docsSupport} className="text-brand hover:underline">
            support guide
          </Link>
          .
        </p>
        <a
          href={PUBLIC_EXTERNAL.supportEmail}
          className={cn(buttonVariants({ variant: 'primary', size: 'md' }), 'inline-flex')}
        >
          Write to support
        </a>
      </div>

      <Prose>
        <h2>Useful links</h2>
        <ul>
          <li>
            <Link href={PUBLIC_ROUTES.status}>System status</Link>
          </li>
          <li>
            <Link href={PUBLIC_ROUTES.docsQuickstart}>Quickstart</Link>
          </li>
          <li>
            <Link href={PUBLIC_ROUTES.docsSupport}>Support guide</Link>
          </li>
        </ul>
      </Prose>
    </PublicPage>
  );
}
