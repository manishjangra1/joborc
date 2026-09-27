import type { ReactNode } from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface PageHeaderProps {
  title: string;
  description?: string;
  breadcrumbs?: BreadcrumbItem[];
  actions?: ReactNode;
  className?: string;
  /** Compact operate-console chrome (default). */
  density?: 'compact' | 'comfortable';
}

export function PageHeader({
  title,
  description,
  breadcrumbs,
  actions,
  className,
  density = 'compact',
}: PageHeaderProps) {
  const compact = density === 'compact';
  return (
    <header
      className={cn(
        compact
          ? 'flex flex-col gap-3 border-b border-border/80 pb-3 sm:flex-row sm:items-center sm:justify-between'
          : 'mb-6 space-y-3',
        className,
      )}
    >
      {breadcrumbs && breadcrumbs.length > 0 ? (
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-sm text-fg-muted">
          {breadcrumbs.map((crumb, i) => {
            const isLast = i === breadcrumbs.length - 1;
            return (
              <span key={`${crumb.label}-${i}`} className="inline-flex items-center gap-1">
                {i > 0 ? <ChevronRight className="h-3.5 w-3.5" aria-hidden /> : null}
                {crumb.href && !isLast ? (
                  <Link href={crumb.href} className="hover:text-fg">
                    {crumb.label}
                  </Link>
                ) : (
                  <span className={isLast ? 'text-fg-secondary' : undefined}>{crumb.label}</span>
                )}
              </span>
            );
          })}
        </nav>
      ) : null}
      <div className={cn(compact ? undefined : 'flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between', 'contents sm:contents')}>
        <div className={compact ? undefined : 'space-y-1'}>
          <h1
            className={cn(
              'font-semibold tracking-tight text-fg',
              compact ? 'text-xl' : 'text-2xl',
            )}
          >
            {title}
          </h1>
          {description ? (
            <p className="max-w-2xl text-sm text-fg-secondary">{description}</p>
          ) : null}
        </div>
        {actions ? (
          <div className="flex flex-wrap items-center gap-2">{actions}</div>
        ) : null}
      </div>
    </header>
  );
}
