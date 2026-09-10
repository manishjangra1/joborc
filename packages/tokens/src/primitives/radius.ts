/**
 * @jobinn/tokens — Primitive Radius Scale (ADR-SP-002 Anti-Pill, ADR-P5-PRIM-001)
 *
 * Restrained soft-rectangle scale. Full pill reserved for circular icons/avatars.
 */

export const primitiveRadius = {
  none: '0px',
  sm: '4px',
  md: '8px',
  lg: '12px',
  xl: '16px',
  full: '9999px',
} as const;
