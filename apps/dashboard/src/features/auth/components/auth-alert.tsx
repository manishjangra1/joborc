import type { ReactNode } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export function AuthAlert({
  tone = 'danger',
  children,
  className,
}: {
  tone?: 'danger' | 'success' | 'info';
  children: ReactNode;
  className?: string;
}) {
  const Icon = tone === 'success' ? CheckCircle2 : AlertCircle;

  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={cn(
        'flex items-start gap-2 border p-3 font-mono text-xs leading-relaxed',
        tone === 'danger' && 'border-danger/40 bg-danger/10 text-danger',
        tone === 'success' && 'border-success/30 bg-success/10 text-success',
        tone === 'info' && 'border-border bg-surface-elevated text-fg-secondary',
        className,
      )}
    >
      <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}
