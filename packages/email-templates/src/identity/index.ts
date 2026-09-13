import { escapeHtml } from '../escape.js';
import {
  renderEmailDocument,
  type EmailLayoutContext,
  type RenderedEmail,
} from '../layout.js';

export function renderMagicLinkEmail(
  ctx: EmailLayoutContext,
  vars: { magicLinkUrl: string },
): RenderedEmail {
  return renderEmailDocument(
    {
      ...ctx,
      preheader: 'Your secure JobOrc sign-in link is ready.',
      footerNote:
        'If you did not request this sign-in link, you can ignore this email. The link expires soon.',
    },
    {
      heading: 'Sign in to JobOrc',
      bodyHtml: `<p style="margin:0 0 12px;">Use the button below to finish signing in. This link is single-use and expires soon.</p>`,
      bodyText:
        'Use the link below to finish signing in. This link is single-use and expires soon.',
      cta: { label: 'Sign in', url: vars.magicLinkUrl },
    },
    'Your JobOrc sign-in link',
  );
}

export function renderInvitationEmail(
  ctx: EmailLayoutContext,
  vars: { orgName: string; inviteUrl: string },
): RenderedEmail {
  const org = escapeHtml(vars.orgName);
  return renderEmailDocument(
    {
      ...ctx,
      preheader: `Join ${vars.orgName} on JobOrc.`,
      footerNote:
        'If you were not expecting this invitation, you can ignore this email.',
    },
    {
      heading: `You're invited to ${vars.orgName}`,
      bodyHtml: `<p style="margin:0 0 12px;">You've been invited to join <strong style="color:inherit;">${org}</strong> on JobOrc. Accept the invitation to get access to the workspace.</p>`,
      bodyText: `You've been invited to join ${vars.orgName} on JobOrc. Accept the invitation to get access to the workspace.`,
      cta: { label: 'Accept invitation', url: vars.inviteUrl },
    },
    `You're invited to ${vars.orgName} on JobOrc`,
  );
}

export function renderEmailVerificationEmail(
  ctx: EmailLayoutContext,
  vars: { verifyUrl: string },
): RenderedEmail {
  return renderEmailDocument(
    {
      ...ctx,
      preheader: 'Confirm your email to finish setting up JobOrc.',
      footerNote:
        'If you did not create a JobOrc account, you can ignore this email.',
    },
    {
      heading: 'Verify your email',
      bodyHtml: `<p style="margin:0 0 12px;">Welcome to JobOrc. Confirm your email address to secure your account and unlock the dashboard.</p>`,
      bodyText:
        'Welcome to JobOrc. Confirm your email address to secure your account and unlock the dashboard.',
      cta: { label: 'Verify email', url: vars.verifyUrl },
    },
    'Verify your JobOrc email',
  );
}

export function renderPasswordResetEmail(
  ctx: EmailLayoutContext,
  vars: { resetUrl: string },
): RenderedEmail {
  return renderEmailDocument(
    {
      ...ctx,
      preheader: 'Reset your JobOrc password.',
      footerNote:
        'If you did not request a password reset, you can ignore this email — your password will stay the same.',
    },
    {
      heading: 'Reset your password',
      bodyHtml: `<p style="margin:0 0 12px;">We received a request to reset your JobOrc password. This link expires soon and can be used only once.</p>`,
      bodyText:
        'We received a request to reset your JobOrc password. This link expires soon and can be used only once.',
      cta: { label: 'Reset password', url: vars.resetUrl },
    },
    'Reset your JobOrc password',
  );
}
