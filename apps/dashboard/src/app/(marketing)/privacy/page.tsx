import type { Metadata } from 'next';
import Link from 'next/link';
import { PublicPage, Prose } from '@/features/landing/components/public-page';
import { PUBLIC_EXTERNAL, PUBLIC_ROUTES, PUBLIC_SITE } from '@/config/public-routes';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'How JobOrc collects and processes personal data during private beta.',
  openGraph: {
    title: 'Privacy Policy — JobOrc',
    description: 'How JobOrc handles account and usage data.',
    url: `${PUBLIC_SITE.origin}/privacy`,
    siteName: PUBLIC_SITE.siteName,
    type: 'website',
  },
};

export default function PrivacyPage() {
  return (
    <PublicPage
      header={{
        eyebrow: 'Legal',
        title: 'Privacy Policy',
        description: 'How we handle account and usage data in the JobOrc private beta.',
      }}
    >
      <Prose>
        <p className="font-mono text-xs text-fg-muted">Last updated: 27 September 2026</p>

        <h2>1. Who we are</h2>
        <p>
          JobOrc (&quot;we&quot;) operates a background-job platform. Contact:{' '}
          <a href={PUBLIC_EXTERNAL.supportEmail}>{PUBLIC_EXTERNAL.supportEmailAddress}</a>.
        </p>

        <h2>2. Data we collect</h2>
        <ul>
          <li>
            <strong>Account data</strong> — email, name, password hash, session tokens
          </li>
          <li>
            <strong>Organization data</strong> — org/project names, memberships, API key metadata
          </li>
          <li>
            <strong>Job data</strong> — payloads, logs, and telemetry you enqueue (customer content)
          </li>
          <li>
            <strong>Billing data</strong> — subscription state via Paddle; we do not store full card
            numbers
          </li>
          <li>
            <strong>Technical logs</strong> — IP, user-agent, request identifiers for security and
            debugging
          </li>
        </ul>

        <h2>3. How we use data</h2>
        <p>
          We use data to authenticate you, run the Service, send transactional email, enforce
          quotas, and improve reliability. We do not sell personal data.
        </p>

        <h2>4. Processors</h2>
        <p>
          Depending on deployment: cloud host, Postgres/Redis/object storage, SMTP provider, and
          Paddle for payments. Design partners should confirm the processor list for their
          environment with us.
        </p>

        <h2>5. Retention</h2>
        <p>
          Account and job data are retained while your account is active and for a limited period
          afterward for backups and dispute handling. You may request deletion via{' '}
          <Link href={PUBLIC_ROUTES.contact}>Contact</Link>.
        </p>

        <h2>6. Security</h2>
        <p>
          We use TLS in transit (on staging/production hosts), hashed passwords, scoped API keys,
          and tenant isolation on job data. No method of transmission is 100% secure.
        </p>

        <h2>7. Your rights</h2>
        <p>
          Depending on your jurisdiction, you may request access, correction, or deletion of
          personal data. Email{' '}
          <a href={PUBLIC_EXTERNAL.supportEmail}>{PUBLIC_EXTERNAL.supportEmailAddress}</a>.
        </p>

        <h2>8. Changes</h2>
        <p>
          We may update this policy; the &quot;Last updated&quot; date will change. Material changes
          during beta will be called out in release notes when practical.
        </p>
      </Prose>
    </PublicPage>
  );
}
