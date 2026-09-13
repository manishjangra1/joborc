import { cn } from '@/lib/utils';

/**
 * Shared control chrome — restrained Burnt Signal Orange focus accent.
 */
export const controlSurfaceClass = cn(
  'rounded-[var(--joborc-radius-sm)] border bg-[var(--joborc-control-bg)]',
  'border-[var(--joborc-control-border)]',
  'hover:border-[var(--joborc-color-border-strong)]',
  'outline-none focus:outline-none focus-visible:outline-none',
  'focus:border-[var(--joborc-color-brand)]',
  'focus-visible:border-[var(--joborc-color-brand)]',
  'focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--joborc-color-brand)_18%,transparent)]',
  'focus-visible:shadow-[0_0_0_3px_color-mix(in_srgb,var(--joborc-color-brand)_18%,transparent)]',
);

export const controlOpenClass = cn(
  'border-[var(--joborc-color-brand)]',
  'shadow-[0_0_0_3px_color-mix(in_srgb,var(--joborc-color-brand)_18%,transparent)]',
);
