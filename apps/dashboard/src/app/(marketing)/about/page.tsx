import type { Metadata } from 'next';
import Link from 'next/link';
import { PublicPage, Prose } from '@/features/landing/components/public-page';
import { PUBLIC_ROUTES, PUBLIC_SITE } from '@/config/public-routes';

export const metadata: Metadata = {
  title: 'About',
  description: 'What JobOrc is, why it exists, and how we think about background job infrastructure.',
  openGraph: {
    title: 'About — JobOrc',
    description: 'Background jobs without building the infrastructure yourself.',
    url: `${PUBLIC_SITE.origin}/about`,
    siteName: PUBLIC_SITE.siteName,
    type: 'website',
  },
};

export default function AboutPage() {
  return (
    <PublicPage
      header={{
        eyebrow: 'About',
        title: 'Serious infrastructure for asynchronous work.',
        description:
          'JobOrc exists so teams can run background jobs without owning queue plumbing, lease reclaim, and retry mechanics.',
      }}
    >
      <Prose>
        <h2>What JobOrc is</h2>
        <p>
          A multi-tenant background job platform. You enqueue work from your application. JobOrc
          stores it, dispatches it to workers, retries failures, and shows you every attempt in the
          console.
        </p>

        <h2>Why it exists</h2>
        <p>
          Most products eventually need email, billing settlement, imports, webhooks, and scheduled
          cleanup. Stitching Redis locks, cron daemons, and ad-hoc retry loops for each product is
          expensive and fragile. JobOrc is the control plane and data plane for that work.
        </p>

        <h2>Engineering philosophy</h2>
        <ul>
          <li>Postgres is the system of record for jobs</li>
          <li>Workers claim leases and heartbeat while running</li>
          <li>Retries and dead-letter handling are server-owned</li>
          <li>Observability is part of the product, not an afterthought</li>
        </ul>

        <h2>Where we are</h2>
        <p>
          JobOrc is in <strong>private beta</strong>. Features, quotas, and billing may change.
          There is no uptime SLA during beta. See <Link href={PUBLIC_ROUTES.status}>Status</Link>,{' '}
          <Link href={PUBLIC_ROUTES.docs}>Docs</Link>, and{' '}
          <Link href={PUBLIC_ROUTES.contact}>Contact</Link>.
        </p>
      </Prose>
    </PublicPage>
  );
}
