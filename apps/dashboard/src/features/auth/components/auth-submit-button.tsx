import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

type AuthSubmitState = 'idle' | 'loading' | 'success';

export function AuthSubmitButton({
  state = 'idle',
  idleLabel,
  loadingLabel,
  successLabel,
  className,
  disabled,
  ...props
}: Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
  state?: AuthSubmitState;
  idleLabel: ReactNode;
  loadingLabel: ReactNode;
  successLabel?: ReactNode;
}) {
  const busy = state !== 'idle';

  return (
    <button
      type="submit"
      disabled={disabled || busy}
      aria-busy={busy}
      className={cn(
        'inline-flex h-10 w-full cursor-pointer select-none items-center justify-center gap-2 rounded-[var(--joborc-radius-sm)] font-mono text-xs font-semibold transition-colors',
        'bg-brand text-brand-fg hover:bg-brand-hover active:bg-brand-active',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-bg',
        'disabled:pointer-events-none disabled:opacity-60',
        className,
      )}
      {...props}
    >
      {state === 'loading' ? (
        <>
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          <span>{loadingLabel}</span>
        </>
      ) : state === 'success' ? (
        <>
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{successLabel ?? idleLabel}</span>
        </>
      ) : (
        <span>{idleLabel}</span>
      )}
    </button>
  );
}
