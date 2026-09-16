/**
 * @joborc/tokens — Primitive Color Scales (Monochrome + Orange)
 *
 * Neutrals: ash / graphite monochrome.
 * Brand: JobOrc burnt-orange accent.
 * Status: Success, Warning, Danger, Info.
 *
 * Anti-pattern: no purple/indigo brand; no Ink & Signal teal revival.
 */

export const primitiveAsh = {
  0: '#FFFFFF',
  50: '#FAFAF8',
  100: '#F6F7F4',
  200: '#E5E7EB',
  300: '#D1D5DB',
  400: '#9AA0A6',
  500: '#5F6368',
  600: '#3C4043',
  700: '#1E1E1E',
  800: '#111111',
  900: '#0A0A0A',
} as const;

export const primitiveBrand = {
  50: '#FDF6F0',
  100: '#F9E8DE',
  200: '#F3D1BD',
  300: '#E9A884',
  400: '#D87E50',
  500: '#C65D2E',
  600: '#B04D22',
  700: '#8E3C18',
} as const;

export const primitiveSuccess = {
  50: '#F0FDF4',
  100: '#DCFCE7',
  200: '#BBF7D0',
  300: '#86EFAC',
  400: '#4ADE80',
  500: '#22C55E',
  600: '#16A34A',
  700: '#15803D',
} as const;

export const primitiveWarning = {
  50: '#FFFBEB',
  100: '#FEF3C7',
  200: '#FDE68A',
  300: '#FCD34D',
  400: '#FBBF24',
  500: '#F59E0B',
  600: '#D97706',
  700: '#B45309',
} as const;

export const primitiveDanger = {
  50: '#FEF2F2',
  100: '#FEE2E2',
  200: '#FECACA',
  300: '#FCA5A5',
  400: '#F87171',
  500: '#EF4444',
  600: '#DC2626',
  700: '#B91C1C',
} as const;

export const primitiveInfo = {
  50: '#EFF6FF',
  100: '#DBEAFE',
  200: '#BFDBFE',
  300: '#93C5FD',
  400: '#60A5FA',
  500: '#3B82F6',
  600: '#2563EB',
  700: '#1D4ED8',
} as const;

/** @deprecated Use primitiveAsh — kept alias for migration safety */
export const primitiveInk = primitiveAsh;
/** @deprecated Use primitiveBrand — kept alias for migration safety */
export const primitiveSignal = primitiveBrand;

export const primitiveColors = {
  ash: primitiveAsh,
  brand: primitiveBrand,
  /** @deprecated */
  ink: primitiveAsh,
  /** @deprecated */
  signal: primitiveBrand,
  success: primitiveSuccess,
  warning: primitiveWarning,
  danger: primitiveDanger,
  info: primitiveInfo,
} as const;
