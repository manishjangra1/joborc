import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
  /** When true, omit outer border/bg for use inside an existing Card. */
  embedded?: boolean;
}

export function EmptyState({
  title,
  description,
  icon,
  action,
  className,
  embedded = false,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-3.5 text-center',
        embedded
          ? 'px-4 py-12'
          : 'rounded-[var(--jobinn-radius-sm)] border border-border bg-surface px-6 py-16',
        className,
      )}
    >
      {icon ? <div className="text-fg-muted flex items-center justify-center">{icon}</div> : null}
      <div className="flex flex-col items-center text-center space-y-1 max-w-lg">
        <h3 className="text-base font-semibold text-fg text-center">{title}</h3>
        {description ? (
          <p className="max-w-md text-sm text-fg-secondary text-center mx-auto leading-relaxed">
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="mt-1 flex items-center justify-center">{action}</div> : null}
    </div>
  );
}

