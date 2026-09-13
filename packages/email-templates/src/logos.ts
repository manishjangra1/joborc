/**
 * Inline logo PNG buffers for CID attachments (works without public APP_BASE_URL).
 * Artwork matches apps/dashboard LogoMark / public/logo.svg.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { EMAIL_LOGO_CID } from './assets.js';

export interface EmailAttachment {
  filename: string;
  content: Buffer;
  contentType: string;
  cid: string;
  contentDisposition?: 'inline' | 'attachment';
}

function assetsDir(): string {
  // dist/*.js → ../assets
  return join(dirname(fileURLToPath(import.meta.url)), '..', 'assets');
}

let cached: EmailAttachment[] | null = null;

export function getEmailLogoAttachments(): EmailAttachment[] {
  if (cached) return cached;
  const dir = assetsDir();
  cached = [
    {
      filename: 'logo-light.png',
      content: readFileSync(join(dir, 'logo-light.png')),
      contentType: 'image/png',
      cid: EMAIL_LOGO_CID.light,
      contentDisposition: 'inline',
    },
    {
      filename: 'logo-dark.png',
      content: readFileSync(join(dir, 'logo-dark.png')),
      contentType: 'image/png',
      cid: EMAIL_LOGO_CID.dark,
      contentDisposition: 'inline',
    },
  ];
  return cached;
}
