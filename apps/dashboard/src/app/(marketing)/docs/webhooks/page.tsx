import type { Metadata } from 'next';
import Link from 'next/link';
import { DocsShell } from '@/features/docs/docs-shell';
import { Prose } from '@/features/landing/components/public-page';

export const metadata: Metadata = {
  title: 'Webhooks — JobOrc Docs',
  description: 'Customer webhooks and Paddle billing webhook notes.',
};

export default function DocsWebhooksPage() {
  return (
    <DocsShell activeHref="/docs/webhooks">
      <Prose>
        <h2>Webhooks</h2>

        <h3>Your application webhooks</h3>
        <p>
          Configure HTTPS endpoints in the console to receive job lifecycle notifications. Signatures
          and retry behavior are documented in the console when you create an endpoint. During local
          development, HTTP may be allowed only when the platform explicitly enables it.
        </p>

        <h3>Paddle (billing)</h3>
        <p>
          JobOrc receives Paddle subscription events at <code>POST /v1/webhooks/paddle</code>. During
          private beta we typically use <strong>Paddle sandbox</strong>. Point the Paddle dashboard
          webhook URL at your public API host (use a tunnel such as ngrok for laptop demos).
        </p>

        <p>
          Upgrades in the console Billing page should reflect after a signed{' '}
          <code>transaction.completed</code> (or equivalent) event. See{' '}
          <Link href="/pricing">Pricing</Link> for plan intent.
        </p>
      </Prose>
    </DocsShell>
  );
}
