import { cn } from '@/lib/utils';

/**
 * Shared control chrome — black/white Ash focus (not brand lime).
 * Avoid Tailwind ring opacity modifiers with CSS-var colors — they fail and
 * fall back to the default blue ring.
 */
export const controlSurfaceClass = cn(
  'rounded-[var(--jobinn-radius-sm)] border bg-[var(--jobinn-control-bg)]',
  'border-[var(--jobinn-control-border)]',
  'hover:border-[var(--jobinn-color-border-strong)]',
  'outline-none focus:outline-none focus-visible:outline-none',
  'focus:border-[var(--jobinn-color-fg)]',
  'focus-visible:border-[var(--jobinn-color-fg)]',
  'focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--jobinn-color-fg)_18%,transparent)]',
  'focus-visible:shadow-[0_0_0_3px_color-mix(in_srgb,var(--jobinn-color-fg)_18%,transparent)]',
);

export const controlOpenClass = cn(
  'border-[var(--jobinn-color-fg)]',
  'shadow-[0_0_0_3px_color-mix(in_srgb,var(--jobinn-color-fg)_18%,transparent)]',
);
