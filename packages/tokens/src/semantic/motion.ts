/**
 * @jobinn/tokens — Semantic Motion Tokens
 */

import { primitiveDuration, primitiveEasing } from '../primitives/motion.js';

export const semanticMotion = {
  'duration-instant': primitiveDuration.instant,
  'duration-fast': primitiveDuration.fast,
  'duration-normal': primitiveDuration.normal,
  'duration-slow': primitiveDuration.slow,
  
  'ease-standard': primitiveEasing.standard,
  'ease-presence': primitiveEasing.presence,
  'ease-hierarchy': primitiveEasing.hierarchy,
  'ease-feedback': primitiveEasing.feedback,
  'ease-linear': primitiveEasing.linear,
} as const;
