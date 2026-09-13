import { escapeAttr, escapeHtml } from './escape.js';
import { resolveEmailAssetUrls, type EmailAssetUrls } from './assets.js';
import {
  getEmailLogoAttachments,
  type EmailAttachment,
} from './logos.js';
import {
  DEFAULT_EMAIL_THEME,
  emailThemes,
  type EmailThemeId,
  type EmailThemePalette,
} from './theme.js';

export interface RenderedEmail {
  subject: string;
  text: string;
  html: string;
  /** Inline CID logo PNGs matching the app LogoMark. */
  attachments: EmailAttachment[];
}

export interface EmailLayoutContext {
  appBaseUrl: string;
  /** Forced theme override; omit to emit dual-theme (prefers-color-scheme). */
  theme?: EmailThemeId;
  preheader?: string;
  footerNote?: string;
}

export interface EmailContentBlock {
  heading: string;
  bodyHtml: string;
  bodyText: string;
  cta?: { label: string; url: string };
  secondaryNote?: string;
}

function paletteCss(p: EmailThemePalette, prefix: string): string {
  return [
    `${prefix}{background-color:${p.bg} !important;}`,
    `${prefix} .email-card{background-color:${p.surface} !important;border-color:${p.border} !important;}`,
    `${prefix} .email-fg{color:${p.fg} !important;}`,
    `${prefix} .email-fg-secondary{color:${p.fgSecondary} !important;}`,
    `${prefix} .email-fg-muted{color:${p.fgMuted} !important;}`,
    `${prefix} .email-border{border-color:${p.border} !important;}`,
    `${prefix} .email-btn{background-color:${p.brand} !important;color:${p.brandFg} !important;}`,
    `${prefix} .email-brand-bar{background-color:${p.brand} !important;}`,
    `${prefix} .email-link{color:${p.brand} !important;}`,
  ].join('');
}

/** App LogoMark via CID-attached PNGs (theme swap with prefers-color-scheme). */
function logoBlock(assets: EmailAssetUrls): string {
  const lightSrc = escapeAttr(assets.logoLightCid);
  const darkSrc = escapeAttr(assets.logoDarkCid);
  const forcedLight = escapeAttr(assets.logoLightCid);

  return `
    <!--[if !mso]><!-->
    <img
      class="email-logo-light"
      src="${lightSrc}"
      width="40"
      height="40"
      alt="JobOrc"
      style="display:block;border:0;outline:none;text-decoration:none;width:40px;height:40px;"
    />
    <img
      class="email-logo-dark"
      src="${darkSrc}"
      width="40"
      height="40"
      alt="JobOrc"
      style="display:none;border:0;outline:none;text-decoration:none;width:40px;height:40px;"
    />
    <!--<![endif]-->
    <!--[if mso]>
    <img src="${forcedLight}" width="40" height="40" alt="JobOrc" style="display:block;border:0;width:40px;height:40px;" />
    <![endif]-->
  `.trim();
}

export function renderEmailDocument(
  ctx: EmailLayoutContext,
  content: EmailContentBlock,
  subject: string,
): RenderedEmail {
  const assets = resolveEmailAssetUrls(ctx.appBaseUrl);
  const light = emailThemes.light;
  const dark = emailThemes.dark;
  const forced = ctx.theme ?? null;
  const base = forced ? emailThemes[forced] : light;

  const themeStyles = forced
    ? paletteCss(emailThemes[forced], 'body, .email-root')
    : [
        paletteCss(light, 'body, .email-root'),
        `@media (prefers-color-scheme: dark){${paletteCss(dark, 'body, .email-root')}`,
        `.email-logo-light{display:none !important;}`,
        `.email-logo-dark{display:block !important;}}`,
        `[data-ogsc] .email-logo-light{display:none !important;}`,
        `[data-ogsc] .email-logo-dark{display:block !important;}`,
      ].join('');

  const preheader = ctx.preheader
    ? `<div style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all;">${escapeHtml(ctx.preheader)}</div>`
    : '';

  const ctaHtml = content.cta
    ? `
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0 8px;">
        <tr>
          <td class="email-btn" style="border-radius:${base.radiusSm};background-color:${base.brand};">
            <a href="${escapeAttr(content.cta.url)}" style="display:inline-block;padding:12px 20px;font-family:Inter,Segoe UI,Helvetica,Arial,sans-serif;font-size:14px;font-weight:600;line-height:1.25;color:${base.brandFg};text-decoration:none;border-radius:${base.radiusSm};">
              ${escapeHtml(content.cta.label)}
            </a>
          </td>
        </tr>
      </table>
      <p class="email-fg-muted" style="margin:0 0 4px;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:12px;line-height:1.5;color:${base.fgMuted};word-break:break-all;">
        Or open this link:<br/>
        <a class="email-link" href="${escapeAttr(content.cta.url)}" style="color:${base.brand};text-decoration:underline;">${escapeHtml(content.cta.url)}</a>
      </p>
    `
    : '';

  const secondary = content.secondaryNote
    ? `<p class="email-fg-muted" style="margin:20px 0 0;font-family:Inter,Segoe UI,Helvetica,Arial,sans-serif;font-size:13px;line-height:1.5;color:${base.fgMuted};">${escapeHtml(content.secondaryNote)}</p>`
    : '';

  const footerNote =
    ctx.footerNote ??
    'This is a transactional message from JobOrc. If you did not expect it, you can ignore this email.';

  const html = `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1"/>
  <meta name="color-scheme" content="light dark"/>
  <meta name="supported-color-schemes" content="light dark"/>
  <title>${escapeHtml(subject)}</title>
  <style>
    :root { color-scheme: light dark; }
    body { margin: 0; padding: 0; -webkit-text-size-adjust: 100%; }
    table { border-collapse: collapse; }
    img { border: 0; display: block; }
    a { color: inherit; }
    .email-logo-dark { display: none !important; }
    ${themeStyles}
  </style>
</head>
<body class="email-root" style="margin:0;padding:0;background-color:${base.bg};">
  ${preheader}
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="email-root" style="background-color:${base.bg};width:100%;">
    <tr>
      <td align="center" style="padding:32px 16px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;width:100%;">
          <tr>
            <td style="padding:0 0 20px;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td style="vertical-align:middle;padding-right:12px;">${logoBlock(assets)}</td>
                  <td class="email-fg" style="vertical-align:middle;font-family:Inter,Segoe UI,Helvetica,Arial,sans-serif;font-size:16px;font-weight:600;letter-spacing:-0.02em;color:${base.fg};">
                    JobOrc
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td class="email-card email-border" style="background-color:${base.surface};border:1px solid ${base.border};border-radius:${base.radiusMd};overflow:hidden;">
              <div class="email-brand-bar" style="height:3px;line-height:3px;font-size:0;background-color:${base.brand};">&nbsp;</div>
              <div style="padding:28px 28px 32px;">
                <h1 class="email-fg" style="margin:0 0 12px;font-family:Inter,Segoe UI,Helvetica,Arial,sans-serif;font-size:22px;line-height:1.25;font-weight:600;letter-spacing:-0.02em;color:${base.fg};">
                  ${escapeHtml(content.heading)}
                </h1>
                <div class="email-fg-secondary" style="font-family:Inter,Segoe UI,Helvetica,Arial,sans-serif;font-size:15px;line-height:1.6;color:${base.fgSecondary};">
                  ${content.bodyHtml}
                </div>
                ${ctaHtml}
                ${secondary}
              </div>
            </td>
          </tr>
          <tr>
            <td class="email-fg-muted" style="padding:20px 4px 0;font-family:Inter,Segoe UI,Helvetica,Arial,sans-serif;font-size:12px;line-height:1.5;color:${base.fgMuted};">
              ${escapeHtml(footerNote)}
              <br/>
              <a class="email-link" href="${escapeAttr(assets.appBaseUrl)}" style="color:${base.brand};text-decoration:none;">${escapeHtml(assets.appBaseUrl.replace(/^https?:\/\//, ''))}</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const textParts = [
    content.heading,
    '',
    content.bodyText,
  ];
  if (content.cta) {
    textParts.push('', `${content.cta.label}: ${content.cta.url}`);
  }
  if (content.secondaryNote) {
    textParts.push('', content.secondaryNote);
  }
  textParts.push('', footerNote, assets.appBaseUrl);

  return {
    subject,
    text: textParts.join('\n'),
    html,
    attachments: getEmailLogoAttachments(),
  };
}

export { DEFAULT_EMAIL_THEME };
