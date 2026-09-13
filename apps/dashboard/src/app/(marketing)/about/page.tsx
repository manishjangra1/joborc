import type { Metadata } from 'next';
import Link from 'next/link';
import { PublicPage, Prose } from '@/features/landing/components/public-page';

export const metadata: Metadata = {
  title: 'About — JobOrc',
  description: 'What JobOrc is and why it exists.',
};

export default function AboutPage() {
  return (
    <PublicPage
      header={{
        eyebrow: 'About',
        title: 'Background jobs without the plumbing tax',
        description:
          'JobOrc is durable job infrastructure: enqueue work, run workers with leases, retry safely, and observe every attempt.',
      }}
    >
      <Prose>
        <h2>What we build</h2>
        <p>
          Teams should not stitch Redis locks, cron daemons, and ad-hoc retry loops for every product.
          JobOrc provides a multi-tenant control plane and data plane so your app focuses on handlers —
          not queue plumbing.
        </p>

        <h2>Who it is for</h2>
        <ul>
          <li>Product engineers shipping async workflows (email, billing, imports)</li>
          <li>Platform teams standardizing job execution across services</li>
          <li>Design partners validating JobOrc before general availability</li>
        </ul>

        <h2>Where we are</h2>
        <p>
          We are in <strong>private beta</strong>. Payments may use Paddle sandbox. See{' '}
          <Link href="/status">Status</Link>, <Link href="/docs">Docs</Link>, and{' '}
          <Link href="/contact">Contact</Link>.
        </p>
      </Prose>
    </PublicPage>
  );
}
