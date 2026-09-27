import type { Metadata } from 'next';
import Link from 'next/link';
import {
  PUBLIC_STATUS,
  statusDotClass,
  statusLabel,
  type StatusLevel,
} from '@/config/public-status';
import { PUBLIC_ROUTES, PUBLIC_SITE } from '@/config/public-routes';
import { PublicPage } from '@/features/landing/components/public-page';
import { cn } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'Status',
  description: 'JobOrc component status board. Updated by operators when systems degrade.',
  openGraph: {
    title: 'Status — JobOrc',
    description: 'Current JobOrc component status.',
    url: `${PUBLIC_SITE.origin}/status`,
    siteName: PUBLIC_SITE.siteName,
    type: 'website',
  },
};

function LevelBadge({ level }: { level: StatusLevel }) {
  return (
    <span className="inline-flex items-center gap-2 font-mono text-xs text-fg">
      <span className={cn('h-1.5 w-1.5 rounded-full', statusDotClass(level))} aria-hidden="true" />
      {statusLabel(level)}
    </span>
  );
}

export default function StatusPage() {
  const cfg = PUBLIC_STATUS;
  const updated = new Date(cfg.updatedAt).toUTCString();

  return (
    <PublicPage
      narrow={false}
      header={{
        eyebrow: 'Status',
        title: cfg.summary,
        description: `Last updated ${updated}. This board is operator-edited — not a live probe display.`,
      }}
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border border-border bg-surface p-5">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-fg-muted">Overall</p>
          <div className="mt-2">
            <LevelBadge level={cfg.overall} />
          </div>
        </div>
        <Link
          href={cfg.supportUrl}
          className="font-mono text-xs text-brand transition-colors hover:text-brand-hover"
        >
          Contact support →
        </Link>
      </div>

      <ul className="divide-y divide-border border border-border bg-surface">
        {cfg.components.map((c) => (
          <li
            key={c.id}
            className="flex flex-col justify-between gap-2 p-4 sm:flex-row sm:items-center"
          >
            <div className="min-w-0">
              <p className="text-sm font-semibold text-fg">{c.name}</p>
              <p className="text-xs text-fg-secondary">{c.description}</p>
            </div>
            <LevelBadge level={c.status} />
          </li>
        ))}
      </ul>

      <p className="mt-6 max-w-2xl font-mono text-xs text-fg-muted">
        External monitors should probe the API <code className="text-fg">/readyz</code> endpoint.
        For incidents, see{' '}
        <Link href={PUBLIC_ROUTES.docsSupport} className="text-brand hover:underline">
          Support
        </Link>
        .
      </p>
    </PublicPage>
  );
}
