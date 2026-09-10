/**
 * @jobinn/tokens — Primitive Motion Tokens (ADR-MO-001 Three Roles, ADR-MO-002)
 *
 * Three intentional roles: Presence, Hierarchy, Feedback.
 * Includes prefers-reduced-motion definitions.
 */

export const primitiveDuration = {
  instant: '0ms',
  fast: '150ms',
  normal: '250ms',
  slow: '350ms',
} as const;

export const primitiveEasing = {
  standard: 'cubic-bezier(0.2, 0, 0, 1)',
  presence: 'cubic-bezier(0, 0, 0.2, 1)',
  hierarchy: 'cubic-bezier(0.4, 0, 0.2, 1)',
  feedback: 'cubic-bezier(0.2, 0, 0, 1)',
  linear: 'linear',
} as const;
