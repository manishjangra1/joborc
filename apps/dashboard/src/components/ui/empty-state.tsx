import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({
  title,
  description,
  icon,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-3 rounded-[var(--jobinn-radius-sm)] border border-dashed border-border bg-surface-elevated px-6 py-16 text-center',
        className,
      )}
    >
      {icon ? <div className="text-fg-muted">{icon}</div> : null}
      <div className="space-y-1">
        <h3 className="text-base font-semibold text-fg">{title}</h3>
        {description ? (
          <p className="max-w-md text-sm text-fg-secondary">{description}</p>
        ) : null}
      </div>
      {action}
    </div>
  );
}
