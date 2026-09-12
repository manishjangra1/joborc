import { cn } from '@/lib/utils';

/**
 * Shared control chrome — restrained Burnt Signal Orange focus accent.
 */
export const controlSurfaceClass = cn(
  'rounded-[var(--jobinn-radius-sm)] border bg-[var(--jobinn-control-bg)]',
  'border-[var(--jobinn-control-border)]',
  'hover:border-[var(--jobinn-color-border-strong)]',
  'outline-none focus:outline-none focus-visible:outline-none',
  'focus:border-[var(--jobinn-color-brand)]',
  'focus-visible:border-[var(--jobinn-color-brand)]',
  'focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--jobinn-color-brand)_18%,transparent)]',
  'focus-visible:shadow-[0_0_0_3px_color-mix(in_srgb,var(--jobinn-color-brand)_18%,transparent)]',
);

export const controlOpenClass = cn(
  'border-[var(--jobinn-color-brand)]',
  'shadow-[0_0_0_3px_color-mix(in_srgb,var(--jobinn-color-brand)_18%,transparent)]',
);
