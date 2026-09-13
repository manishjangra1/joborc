/**
 * Email logo CIDs + hosted paths.
 * PNGs in package assets match apps/dashboard LogoMark / public/logo.svg.
 */
export const EMAIL_LOGO_CID = {
  light: 'joborc-logo-light@joborc',
  dark: 'joborc-logo-dark@joborc',
} as const;

/** Hosted fallback paths (dashboard public/) when CID is unavailable. */
export const EMAIL_ASSET_PATHS = {
  logoLight: '/email/logo-light.png',
  logoDark: '/email/logo-dark.png',
} as const;

export interface EmailAssetUrls {
  logoLightUrl: string;
  logoDarkUrl: string;
  /** cid: URLs preferred for multipart email. */
  logoLightCid: string;
  logoDarkCid: string;
  appBaseUrl: string;
}

export function resolveEmailAssetUrls(appBaseUrl: string): EmailAssetUrls {
  const base = appBaseUrl.replace(/\/$/, '');
  return {
    appBaseUrl: base,
    logoLightUrl: `${base}${EMAIL_ASSET_PATHS.logoLight}`,
    logoDarkUrl: `${base}${EMAIL_ASSET_PATHS.logoDark}`,
    logoLightCid: `cid:${EMAIL_LOGO_CID.light}`,
    logoDarkCid: `cid:${EMAIL_LOGO_CID.dark}`,
  };
}
