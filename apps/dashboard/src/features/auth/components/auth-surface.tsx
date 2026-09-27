import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { AUTH_CONFIG } from '@/config/auth';

export function AuthSurface({
  children,
  eyebrow,
  narrow = false,
  className,
  footer,
}: {
  children: ReactNode;
  eyebrow: string;
  narrow?: boolean;
  className?: string;
  footer?: ReactNode;
}) {
  return (
    <div
      className={cn(
        'mx-auto w-full overflow-hidden border border-border bg-surface text-fg',
        className,
      )}
      style={{
        maxWidth: narrow
          ? AUTH_CONFIG.layout.narrowMaxWidth
          : AUTH_CONFIG.layout.surfaceMaxWidth,
      }}
    >
      <div className="flex items-center gap-2 border-b border-border bg-surface-elevated px-4 py-2.5 font-mono text-[11px]">
        <span className="font-bold text-brand" aria-hidden="true">
          &gt;_
        </span>
        <span className="font-semibold uppercase tracking-[0.14em] text-fg">
          {eyebrow}
        </span>
      </div>

      <div className="bg-surface p-5 sm:p-6">{children}</div>

      {footer ? (
        <div className="border-t border-border bg-surface px-5 py-3.5 sm:px-6">
          {footer}
        </div>
      ) : null}
    </div>
  );
}
