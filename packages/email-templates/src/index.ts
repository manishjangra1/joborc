/**
 * @joborc/email-templates — Versioned transactional email HTML + text
 * (NTF §34). Palettes from @joborc/tokens; theme logos via prefers-color-scheme.
 */

export {
  DEFAULT_EMAIL_THEME,
  emailThemes,
  type EmailThemeId,
  type EmailThemePalette,
} from './theme.js';
export {
  EMAIL_ASSET_PATHS,
  EMAIL_LOGO_CID,
  resolveEmailAssetUrls,
  type EmailAssetUrls,
} from './assets.js';
export { escapeHtml, escapeAttr } from './escape.js';
export {
  renderEmailDocument,
  type EmailContentBlock,
  type EmailLayoutContext,
  type RenderedEmail,
} from './layout.js';
export {
  getEmailLogoAttachments,
  type EmailAttachment,
} from './logos.js';
export {
  renderMagicLinkEmail,
  renderInvitationEmail,
  renderEmailVerificationEmail,
  renderPasswordResetEmail,
} from './identity/index.js';
export {
  renderSpendLimitEmail,
  renderUsageThresholdEmail,
  renderInvoiceFinalizedEmail,
  renderJobFailedEmail,
} from './notifications/index.js';

export const EMAIL_TEMPLATES_PACKAGE = '@joborc/email-templates';
