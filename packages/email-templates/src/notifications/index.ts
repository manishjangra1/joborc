import { escapeHtml } from '../escape.js';
import {
  renderEmailDocument,
  type EmailLayoutContext,
  type RenderedEmail,
} from '../layout.js';

function formatDetailLines(data: Record<string, unknown>): {
  html: string;
  text: string;
} {
  const entries = Object.entries(data).filter(
    ([, value]) => value !== undefined && value !== null && value !== '',
  );
  if (entries.length === 0) {
    return { html: '', text: '' };
  }

  const rows = entries
    .map(([key, value]) => {
      const display =
        typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean'
          ? String(value)
          : JSON.stringify(value);
      return { key, display };
    })
    .slice(0, 12);

  const html = `
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:16px 0 0;border-collapse:collapse;">
      ${rows
        .map(
          ({ key, display }) => `
        <tr>
          <td style="padding:8px 0;border-top:1px solid currentColor;opacity:0.35;font-size:0;line-height:0;">&nbsp;</td>
        </tr>
        <tr>
          <td style="padding:0 0 10px;">
            <div style="font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:11px;letter-spacing:0.04em;text-transform:uppercase;opacity:0.7;margin-bottom:4px;">${escapeHtml(key)}</div>
            <div style="font-family:Inter,Segoe UI,Helvetica,Arial,sans-serif;font-size:14px;word-break:break-word;">${escapeHtml(display)}</div>
          </td>
        </tr>
      `,
        )
        .join('')}
    </table>
  `;

  const text = rows.map(({ key, display }) => `${key}: ${display}`).join('\n');
  return { html, text };
}

export function renderSpendLimitEmail(
  ctx: EmailLayoutContext,
  vars: { data: Record<string, unknown>; dashboardUrl?: string },
): RenderedEmail {
  const details = formatDetailLines(vars.data);
  return renderEmailDocument(
    {
      ...ctx,
      preheader: 'A spend limit event was triggered for your organization.',
    },
    {
      heading: 'Spend limit notification',
      bodyHtml: `<p style="margin:0;">A spend limit event was triggered for your organization.${details.html}</p>`,
      bodyText: `A spend limit event was triggered for your organization.\n${details.text}`,
      cta: vars.dashboardUrl
        ? { label: 'Open dashboard', url: vars.dashboardUrl }
        : undefined,
    },
    '[JobOrc] Spend limit notification',
  );
}

export function renderUsageThresholdEmail(
  ctx: EmailLayoutContext,
  vars: { data: Record<string, unknown>; dashboardUrl?: string },
): RenderedEmail {
  const details = formatDetailLines(vars.data);
  return renderEmailDocument(
    {
      ...ctx,
      preheader: 'Your organization has reached a usage threshold.',
    },
    {
      heading: 'Usage threshold warning',
      bodyHtml: `<p style="margin:0;">Your organization has reached 80% of included quota for a dimension.${details.html}</p>`,
      bodyText: `Your organization has reached 80% of included quota for a dimension.\n${details.text}`,
      cta: vars.dashboardUrl
        ? { label: 'Review usage', url: vars.dashboardUrl }
        : undefined,
    },
    '[JobOrc] Usage threshold warning',
  );
}

export function renderInvoiceFinalizedEmail(
  ctx: EmailLayoutContext,
  vars: { data: Record<string, unknown>; dashboardUrl?: string },
): RenderedEmail {
  const details = formatDetailLines(vars.data);
  return renderEmailDocument(
    {
      ...ctx,
      preheader: 'A new invoice is ready in JobOrc.',
    },
    {
      heading: 'New invoice ready',
      bodyHtml: `<p style="margin:0;">A new invoice has been finalized for your organization.${details.html}</p>`,
      bodyText: `A new invoice has been finalized for your organization.\n${details.text}`,
      cta: vars.dashboardUrl
        ? { label: 'View billing', url: vars.dashboardUrl }
        : undefined,
    },
    '[JobOrc] New invoice ready',
  );
}

export function renderJobFailedEmail(
  ctx: EmailLayoutContext,
  vars: { data: Record<string, unknown>; dashboardUrl?: string },
): RenderedEmail {
  const details = formatDetailLines(vars.data);
  return renderEmailDocument(
    {
      ...ctx,
      preheader: 'A job execution failed in JobOrc.',
    },
    {
      heading: 'Job failed',
      bodyHtml: `<p style="margin:0;">A job execution failed and may need attention.${details.html}</p>`,
      bodyText: `A job execution failed and may need attention.\n${details.text}`,
      cta: vars.dashboardUrl
        ? { label: 'Inspect job', url: vars.dashboardUrl }
        : undefined,
    },
    '[JobOrc] Job failed',
  );
}
