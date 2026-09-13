import type { Metadata } from 'next';
import Link from 'next/link';
import {
  PUBLIC_STATUS,
  statusDotClass,
  statusLabel,
  type StatusLevel,
} from '@/config/public-status';
import { PublicPage } from '@/features/landing/components/public-page';
import { cn } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'Status — JobOrc',
  description: 'Current JobOrc component status.',
};

function LevelBadge({ level }: { level: StatusLevel }) {
  return (
    <span className="inline-flex items-center gap-2 text-xs font-mono text-fg">
      <span className={cn('h-2 w-2 rounded-full', statusDotClass(level))} />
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
        description: `Updated ${updated}. Operators update this page when components degrade — see support runbook.`,
      }}
    >
      <div className="rounded border border-border bg-surface p-4 mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-widest text-fg-muted">Overall</p>
          <div className="mt-1">
            <LevelBadge level={cfg.overall} />
          </div>
        </div>
        <Link href={cfg.supportUrl} className="text-xs font-mono text-brand hover:underline">
          Contact support →
        </Link>
      </div>

      <ul className="divide-y divide-border rounded border border-border bg-surface">
        {cfg.components.map((c) => (
          <li key={c.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-4">
            <div>
              <p className="text-sm font-semibold text-fg">{c.name}</p>
              <p className="text-xs text-fg-secondary">{c.description}</p>
            </div>
            <LevelBadge level={c.status} />
          </li>
        ))}
      </ul>

      <p className="mt-6 text-xs font-mono text-fg-muted max-w-3xl">
        External uptime monitors should probe the API <code className="text-fg">/readyz</code>{' '}
        endpoint on your staging or production host. This page is the human-readable status board.
      </p>
    </PublicPage>
  );
}
