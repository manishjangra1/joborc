import type { Metadata } from 'next';
import Link from 'next/link';
import { DocsShell } from '@/features/docs/docs-shell';
import { PUBLIC_ROUTES } from '@/config/public-routes';
import { Prose } from '@/features/landing/components/public-page';
import { PUBLIC_DOCS_META } from '@/config/public-docs';

export const metadata: Metadata = {
  title: 'Support — JobOrc Docs',
  description: 'How to get help with JobOrc during private beta.',
};

export default function DocsSupportPage() {
  return (
    <DocsShell activeHref={PUBLIC_ROUTES.docsSupport}>
      <Prose>
        <h2>Support</h2>
        <p>
          Email <a href={`mailto:${PUBLIC_DOCS_META.supportEmail}`}>{PUBLIC_DOCS_META.supportEmail}</a>{' '}
          or use <Link href={PUBLIC_ROUTES.contact}>Contact</Link>.
        </p>

        <h3>What to include</h3>
        <ul>
          <li>Organization ID and Project ID</li>
          <li>Job ID(s) and approximate UTC time</li>
          <li>Request / problem+json <code>code</code> if you have one</li>
          <li>Whether the issue is API, worker, dashboard, billing, or email</li>
        </ul>

        <h3>Severity (beta)</h3>
        <ul>
          <li>
            <strong>Sev-1</strong> — platform down or cross-tenant suspicion → email immediately; check{' '}
            <Link href="/status">Status</Link>
          </li>
          <li>
            <strong>Sev-2</strong> — major feature broken for your tenant → email with repro steps
          </li>
          <li>
            <strong>Sev-3</strong> — questions / minor bugs → email, best-effort reply
          </li>
        </ul>
      </Prose>
    </DocsShell>
  );
}
