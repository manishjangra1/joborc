/**
 * @jobinn/tokens — Primitive Color Scales (ADR-VIS-001 Ink & Signal, ADR-COL-000, ADR-COL-001)
 *
 * Neutrals: Cool ink/slate scale with blue-gray undertones.
 * Accent: Signal electric teal/cyan scale.
 * Status: Success, Warning, Danger, Info scales.
 *
 * Anti-pattern rule: Zero purple/indigo primitives.
 */

export const primitiveInk = {
  0: '#F8FAFC',
  50: '#F1F5F9',
  100: '#E2E8F0',
  200: '#CBD5E1',
  300: '#94A3B8',
  400: '#64748B',
  500: '#475569',
  600: '#334155',
  700: '#1E293B',
  800: '#0F172A',
  900: '#0B1220',
  1000: '#070B14',
  1100: '#05080F',
  1200: '#03050A',
} as const;

export const primitiveSignal = {
  50: '#ECFEFF',
  100: '#CFFAFE',
  200: '#A5F3FC',
  300: '#67E8F9',
  400: '#22D3EE',
  500: '#14B8A6',
  600: '#0D9488',
  700: '#0F766E',
} as const;

export const primitiveSuccess = {
  50: '#ECFDF5',
  100: '#D1FAE5',
  200: '#A7F3D0',
  300: '#6EE7B7',
  400: '#34D399',
  500: '#10B981',
  600: '#059669',
  700: '#047857',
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
  50: '#F0F9FF',
  100: '#E0F2FE',
  200: '#BAE6FD',
  300: '#7DD3FC',
  400: '#38BDF8',
  500: '#0EA5E9',
  600: '#0284C7',
  700: '#0369A1',
} as const;

export const primitiveColors = {
  ink: primitiveInk,
  signal: primitiveSignal,
  success: primitiveSuccess,
  warning: primitiveWarning,
  danger: primitiveDanger,
  info: primitiveInfo,
} as const;
