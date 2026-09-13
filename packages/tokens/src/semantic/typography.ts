/**
 * @joborc/tokens — Semantic Typography Tokens
 */

import {
  primitiveFontFamily,
  primitiveFontSize,
  primitiveFontWeight,
  primitiveLineHeight,
  primitiveLetterSpacing,
  primitiveFontFeatures,
} from '../primitives/typography.js';

export interface TypeRole {
  fontFamily: string;
  fontSize: string;
  fontWeight: string;
  lineHeight: string;
  letterSpacing: string;
  fontFeatureSettings?: string;
}

export const semanticTypography: Record<string, TypeRole> = {
  display: {
    fontFamily: primitiveFontFamily.sans,
    fontSize: primitiveFontSize['4xl'],
    fontWeight: primitiveFontWeight.bold,
    lineHeight: primitiveLineHeight.tight,
    letterSpacing: primitiveLetterSpacing.tighter,
  },
  h1: {
    fontFamily: primitiveFontFamily.sans,
    fontSize: primitiveFontSize['3xl'],
    fontWeight: primitiveFontWeight.semibold,
    lineHeight: primitiveLineHeight.tight,
    letterSpacing: primitiveLetterSpacing.tight,
  },
  h2: {
    fontFamily: primitiveFontFamily.sans,
    fontSize: primitiveFontSize['2xl'],
    fontWeight: primitiveFontWeight.semibold,
    lineHeight: primitiveLineHeight.snug,
    letterSpacing: primitiveLetterSpacing.tight,
  },
  h3: {
    fontFamily: primitiveFontFamily.sans,
    fontSize: primitiveFontSize.xl,
    fontWeight: primitiveFontWeight.semibold,
    lineHeight: primitiveLineHeight.snug,
    letterSpacing: primitiveLetterSpacing.normal,
  },
  h4: {
    fontFamily: primitiveFontFamily.sans,
    fontSize: primitiveFontSize.lg,
    fontWeight: primitiveFontWeight.medium,
    lineHeight: primitiveLineHeight.snug,
    letterSpacing: primitiveLetterSpacing.normal,
  },
  body: {
    fontFamily: primitiveFontFamily.sans,
    fontSize: primitiveFontSize.base,
    fontWeight: primitiveFontWeight.regular,
    lineHeight: primitiveLineHeight.normal,
    letterSpacing: primitiveLetterSpacing.normal,
  },
  'body-strong': {
    fontFamily: primitiveFontFamily.sans,
    fontSize: primitiveFontSize.base,
    fontWeight: primitiveFontWeight.semibold,
    lineHeight: primitiveLineHeight.normal,
    letterSpacing: primitiveLetterSpacing.normal,
  },
  'body-sm': {
    fontFamily: primitiveFontFamily.sans,
    fontSize: primitiveFontSize.sm,
    fontWeight: primitiveFontWeight.regular,
    lineHeight: primitiveLineHeight.normal,
    letterSpacing: primitiveLetterSpacing.normal,
  },
  'body-sm-strong': {
    fontFamily: primitiveFontFamily.sans,
    fontSize: primitiveFontSize.sm,
    fontWeight: primitiveFontWeight.semibold,
    lineHeight: primitiveLineHeight.normal,
    letterSpacing: primitiveLetterSpacing.normal,
  },
  caption: {
    fontFamily: primitiveFontFamily.sans,
    fontSize: primitiveFontSize.xs,
    fontWeight: primitiveFontWeight.regular,
    lineHeight: primitiveLineHeight.normal,
    letterSpacing: primitiveLetterSpacing.wide,
  },
  'caption-strong': {
    fontFamily: primitiveFontFamily.sans,
    fontSize: primitiveFontSize.xs,
    fontWeight: primitiveFontWeight.medium,
    lineHeight: primitiveLineHeight.normal,
    letterSpacing: primitiveLetterSpacing.wide,
  },
  code: {
    fontFamily: primitiveFontFamily.mono,
    fontSize: primitiveFontSize.sm,
    fontWeight: primitiveFontWeight.regular,
    lineHeight: primitiveLineHeight.normal,
    letterSpacing: primitiveLetterSpacing.normal,
    fontFeatureSettings: primitiveFontFeatures.tabular,
  },
  metric: {
    fontFamily: primitiveFontFamily.mono,
    fontSize: primitiveFontSize['2xl'],
    fontWeight: primitiveFontWeight.semibold,
    lineHeight: primitiveLineHeight.tight,
    letterSpacing: primitiveLetterSpacing.tight,
    fontFeatureSettings: primitiveFontFeatures.tabular,
  },
};
