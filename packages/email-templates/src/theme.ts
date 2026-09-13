/**
 * Email theme palettes derived from @joborc/tokens semantic colors.
 * Values are inlined for email clients (no CSS custom properties).
 */
import {
  lightSemanticColors,
  darkSemanticColors,
  primitiveRadius,
} from '@joborc/tokens';

export type EmailThemeId = 'light' | 'dark';

export interface EmailThemePalette {
  bg: string;
  surface: string;
  surfaceElevated: string;
  fg: string;
  fgSecondary: string;
  fgMuted: string;
  border: string;
  borderStrong: string;
  brand: string;
  brandFg: string;
  brandMuted: string;
  danger: string;
  dangerFg: string;
  warning: string;
  warningFg: string;
  success: string;
  successFg: string;
  radiusSm: string;
  radiusMd: string;
}

function fromSemantic(
  colors: typeof lightSemanticColors,
): EmailThemePalette {
  return {
    bg: colors.bg,
    surface: colors.surface,
    surfaceElevated: colors['surface-elevated'],
    fg: colors.fg,
    fgSecondary: colors['fg-secondary'],
    fgMuted: colors['fg-muted'],
    border: colors.border,
    borderStrong: colors['border-strong'],
    brand: colors.brand,
    brandFg: colors['brand-fg'],
    brandMuted: colors['accent-muted'],
    danger: colors.danger,
    dangerFg: colors['danger-fg'],
    warning: colors.warning,
    warningFg: colors['warning-fg'],
    success: colors.success,
    successFg: colors['success-fg'],
    radiusSm: primitiveRadius.sm,
    radiusMd: primitiveRadius.md,
  };
}

export const emailThemes: Record<EmailThemeId, EmailThemePalette> = {
  light: fromSemantic(lightSemanticColors),
  dark: fromSemantic(darkSemanticColors),
};

/** Product default matches dashboard ThemeProvider (light). */
export const DEFAULT_EMAIL_THEME: EmailThemeId = 'light';
