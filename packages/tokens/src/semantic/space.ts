/**
 * @jobinn/tokens — Semantic Space Tokens
 */

import { primitiveSpace } from '../primitives/space.js';

export const semanticSpace = {
  'component-gap-xs': primitiveSpace[1], // 4px
  'component-gap-sm': primitiveSpace[2], // 8px
  'component-gap-md': primitiveSpace[3], // 12px
  'component-gap-lg': primitiveSpace[4], // 16px
  
  'stack-xs': primitiveSpace[1], // 4px
  'stack-sm': primitiveSpace[2], // 8px
  'stack-md': primitiveSpace[4], // 16px
  'stack-lg': primitiveSpace[6], // 24px
  'stack-xl': primitiveSpace[8], // 32px
  
  'inline-xs': primitiveSpace[1], // 4px
  'inline-sm': primitiveSpace[2], // 8px
  'inline-md': primitiveSpace[4], // 16px
  'inline-lg': primitiveSpace[6], // 24px
  
  'section-gap': primitiveSpace[8], // 32px
  'page-padding-x': primitiveSpace[6], // 24px
  'page-padding-y': primitiveSpace[6], // 24px
  'table-cell-x': primitiveSpace[4], // 16px
  'table-cell-y': primitiveSpace[3], // 12px
  'table-cell-compact-y': primitiveSpace[2], // 8px
} as const;
