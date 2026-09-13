/**
 * @joborc/tokens — Primitive Typography (Ash & Lime: Inter + JetBrains Mono)
 */

export const primitiveFontFamily = {
  sans: 'var(--joborc-font-sans, Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif)',
  mono: 'var(--joborc-font-mono, "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace)',
} as const;

export const primitiveFontWeight = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
} as const;

export const primitiveFontSize = {
  caption: '0.75rem', // 12
  small: '0.875rem', // 14
  body: '1rem', // 16
  title: '1.25rem', // 20
  h3: '1.5rem', // 24
  h2: '1.875rem', // 30
  h1: '2.25rem', // 36
  display: '3rem', // 48
  xs: '0.75rem',
  sm: '0.875rem',
  base: '1rem',
  lg: '1.125rem',
  xl: '1.25rem',
  '2xl': '1.5rem',
  '3xl': '1.875rem',
  '4xl': '2.25rem',
  '5xl': '3rem',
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
