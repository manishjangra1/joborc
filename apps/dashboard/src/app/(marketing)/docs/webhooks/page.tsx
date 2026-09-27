import type { Metadata } from 'next';
import Link from 'next/link';
import { DocsShell } from '@/features/docs/docs-shell';
import { PUBLIC_ROUTES } from '@/config/public-routes';
import { Prose } from '@/features/landing/components/public-page';
import { CodeBlock } from '@/components/ui/code-block';

export const metadata: Metadata = {
  title: 'Webhooks — JobOrc Docs',
  description: 'Receive and verify JobOrc signed webhooks; notes on Paddle billing webhooks.',
};

export default function DocsWebhooksPage() {
  return (
    <DocsShell activeHref={PUBLIC_ROUTES.docsWebhooks}>
      <Prose>
        <h2>Webhooks</h2>

        <h3>Your application webhooks</h3>
        <p>
          Register an HTTPS endpoint in the console. JobOrc delivers signed events for job lifecycle
          and related notifications. Return <code>2xx</code> quickly; enqueue heavy work if needed.
        </p>

        <h3>Signature headers</h3>
        <ul>
          <li>
            <code>JobOrc-Signature: v1=&lt;hex&gt;</code> (comma-separated if multiple)
          </li>
          <li>
            <code>JobOrc-Timestamp</code> — unix seconds
          </li>
        </ul>
        <p>
          Signed string: <code>{'`${timestamp}.${rawBody}`'}</code> with HMAC-SHA256. Default clock
          skew tolerance: 300 seconds.
        </p>

        <h3>Verify with the SDK</h3>
        <CodeBlock
          language="ts"
          code={`import { verifyWebhookSignature, parseWebhookEvent } from '@joborc/sdk/webhooks';

const rawBody = await req.text(); // MUST be the raw body string
const ok = verifyWebhookSignature({
  rawBody,
  signatureHeader: req.headers.get('joborc-signature') ?? '',
  timestampHeader: req.headers.get('joborc-timestamp') ?? '',
  secret: process.env.JOBORC_WEBHOOK_SECRET!, // or [newSecret, oldSecret]
});

if (!ok) return new Response('invalid signature', { status: 401 });

const event = JSON.parse(rawBody);
// event.id, event.type, event.organizationId, event.data`}
        />

        <p>
          Capture the <strong>raw body</strong> before JSON middleware re-serializes it, or
          verification will fail.
        </p>

        <h3>Paddle (billing)</h3>
        <p>
          JobOrc receives Paddle subscription events at <code>POST /v1/webhooks/paddle</code>. Point
          the Paddle dashboard webhook URL at your public API host. Console Billing reflects after a
          signed transaction event. See <Link href="/pricing">Pricing</Link>.
        </p>
      </Prose>
    </DocsShell>
  );
}
