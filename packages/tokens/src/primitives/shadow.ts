/**
 * @jobinn/tokens — Primitive Shadow Levels (ADR-SP-003 Borders-First Elevation)
 *
 * Elevation via 0–2 shadows + surface steps.
 */

export const primitiveShadow = {
  0: 'none',
  1: '0 1px 3px 0 rgba(15, 23, 42, 0.08), 0 1px 2px -1px rgba(15, 23, 42, 0.08)',
  2: '0 4px 6px -1px rgba(15, 23, 42, 0.12), 0 2px 4px -2px rgba(15, 23, 42, 0.08)',
} as const;
