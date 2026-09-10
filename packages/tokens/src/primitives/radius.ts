/**
 * @jobinn/tokens — Primitive Radius Scale (Ash & Lime)
 *
 * Border-first, low-radius surfaces. Controls use sm/md soft-rect.
 * full (999) reserved for true circular indicators only — never cards/buttons.
 *
 * none 0 · sm 4 · md 8 · lg 8 · xl 12 · full 999
 */

export const primitiveRadius = {
  none: '0px',
  sm: '4px',
  md: '8px',
  lg: '8px',
  xl: '12px',
  full: '999px',
} as const;
