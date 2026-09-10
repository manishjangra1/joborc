/**
 * @jobinn/tokens — Primitive Typography Tokens (ADR-TY-001 Geist Sans + IBM Plex Mono, ADR-TY-003)
 */

export const primitiveFontFamily = {
  sans: 'var(--jobinn-font-family-sans, "Geist Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif)',
  mono: 'var(--jobinn-font-family-mono, "IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace)',
} as const;

export const primitiveFontWeight = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
} as const;

export const primitiveFontSize = {
  xs: '0.75rem',    // 12px
  sm: '0.875rem',   // 14px
  base: '1rem',      // 16px
  lg: '1.125rem',   // 18px
  xl: '1.25rem',    // 20px
  '2xl': '1.5rem',  // 24px
  '3xl': '1.875rem',// 30px
  '4xl': '2.25rem', // 36px
} as const;

export const primitiveLineHeight = {
  tight: '1.25',
  snug: '1.375',
  normal: '1.5',
  relaxed: '1.625',
  loose: '2',
} as const;

export const primitiveLetterSpacing = {
  tighter: '-0.03em',
  tight: '-0.015em',
  normal: '0em',
  wide: '0.025em',
} as const;

export const primitiveFontFeatures = {
  tabular: '"tnum" 1, "lnum" 1',
  proportional: 'normal',
} as const;
