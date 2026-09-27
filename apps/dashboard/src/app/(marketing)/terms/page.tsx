import type { Metadata } from 'next';
import Link from 'next/link';
import { PublicPage, Prose } from '@/features/landing/components/public-page';
import { PUBLIC_EXTERNAL, PUBLIC_ROUTES, PUBLIC_SITE } from '@/config/public-routes';

export const metadata: Metadata = {
  title: 'Terms of Service',
  description: 'Terms governing use of the JobOrc platform during private beta.',
  openGraph: {
    title: 'Terms of Service — JobOrc',
    description: 'Developer-draft terms for the JobOrc private beta.',
    url: `${PUBLIC_SITE.origin}/terms`,
    siteName: PUBLIC_SITE.siteName,
    type: 'website',
  },
};

export default function TermsPage() {
  return (
    <PublicPage
      header={{
        eyebrow: 'Legal',
        title: 'Terms of Service',
        description:
          'Developer-draft terms for the JobOrc private beta. Not a substitute for counsel-reviewed contracts.',
      }}
    >
      <Prose>
        <p className="font-mono text-xs text-fg-muted">Last updated: 27 September 2026</p>

        <h2>1. Acceptance</h2>
        <p>
          By creating an account or using JobOrc (&quot;the Service&quot;), you agree to these Terms.
          If you use the Service on behalf of an organization, you represent that you have authority
          to bind that organization.
        </p>

        <h2>2. Private beta</h2>
        <p>
          The Service is offered as a <strong>private beta</strong>. Billing, if enabled, may run in
          Paddle sandbox mode. Features, SLAs, and quotas may change without notice. There is{' '}
          <strong>no uptime or support SLA guarantee</strong> during beta.
        </p>

        <h2>3. Accounts and API keys</h2>
        <p>
          You are responsible for safeguarding credentials (passwords, session cookies, API keys).
          Do not share worker or admin keys in client-side code. You must promptly revoke compromised
          keys from the console.
        </p>

        <h2>4. Acceptable use</h2>
        <p>You agree not to:</p>
        <ul>
          <li>Attempt to access another tenant&apos;s data or bypass authorization</li>
          <li>Abuse the API in ways that degrade shared infrastructure</li>
          <li>Use the Service for unlawful activity or to process illegal content</li>
          <li>Reverse engineer the Service except as allowed by law</li>
        </ul>

        <h2>5. Your content</h2>
        <p>
          Job payloads, logs, and configuration you submit remain yours. You grant JobOrc a limited
          license to host and process that data solely to provide the Service. You must not submit
          secrets you are not authorized to store.
        </p>

        <h2>6. Disclaimer</h2>
        <p>
          THE SERVICE IS PROVIDED &quot;AS IS&quot; WITHOUT WARRANTIES OF ANY KIND. TO THE MAXIMUM
          EXTENT PERMITTED BY LAW, JOBORC DISCLAIMS IMPLIED WARRANTIES OF MERCHANTABILITY, FITNESS
          FOR A PARTICULAR PURPOSE, AND NON-INFRINGEMENT.
        </p>

        <h2>7. Limitation of liability</h2>
        <p>
          To the maximum extent permitted by law, JobOrc&apos;s total liability arising from the
          Service will not exceed the greater of (a) fees you paid to JobOrc in the prior three
          months or (b) one hundred US dollars (USD $100).
        </p>

        <h2>8. Termination</h2>
        <p>
          Either party may stop using or providing the Service at any time during beta. Upon
          termination, your access may be revoked and data deleted according to our{' '}
          <Link href={PUBLIC_ROUTES.privacy}>Privacy Policy</Link>.
        </p>

        <h2>9. Contact</h2>
        <p>
          Questions: <Link href={PUBLIC_ROUTES.contact}>Contact</Link> or email{' '}
          <a href={PUBLIC_EXTERNAL.supportEmail}>{PUBLIC_EXTERNAL.supportEmailAddress}</a>.
        </p>
      </Prose>
    </PublicPage>
  );
}
