import type { Metadata } from 'next';
import Link from 'next/link';
import { DocsShell } from '@/features/docs/docs-shell';
import { PUBLIC_ROUTES } from '@/config/public-routes';
import { Prose } from '@/features/landing/components/public-page';
import { formatNumber } from '@/lib/format';
import { PUBLIC_PRICING_FALLBACK } from '@/config/public-pricing';

export const metadata: Metadata = {
  title: 'Limits — JobOrc Docs',
  description: 'Plan limits and fair-use expectations on JobOrc.',
};

export default function DocsLimitsPage() {
  const free = PUBLIC_PRICING_FALLBACK.find((p) => p.code === 'free')!;
  const pro = PUBLIC_PRICING_FALLBACK.find((p) => p.code === 'pro')!;
  const team = PUBLIC_PRICING_FALLBACK.find((p) => p.code === 'team')!;

  const q = (plan: typeof free, dim: string) =>
    plan.includedQuotas.find((x) => x.dimension === dim)?.quantity ?? 0;

  return (
    <DocsShell activeHref={PUBLIC_ROUTES.docsLimits}>
      <Prose>
        <h2>Limits &amp; fair use</h2>
        <p>
          Quotas match the public pricing catalog and the in-app Billing page. Exact enforcement is
          per organization after signup.
        </p>

        <h3>Launch self-serve (summary)</h3>
        <ul>
          <li>
            <strong>Free ($0/mo)</strong> — {formatNumber(q(free, 'executions'))} executions,{' '}
            {q(free, 'projects')} project, {q(free, 'concurrency')} concurrency, {q(free, 'seats')}{' '}
            seat, {q(free, 'retention_tier_days')} day retention. Hard caps (no overage).
          </li>
          <li>
            <strong>Pro ($19/mo)</strong> — {formatNumber(q(pro, 'executions'))} executions,{' '}
            {q(pro, 'projects')} projects, {q(pro, 'concurrency')} concurrency, {q(pro, 'seats')}{' '}
            seats, workflows, optional overage. Annual $190/yr.
          </li>
          <li>
            <strong>Team ($49/mo)</strong> — {formatNumber(q(team, 'executions'))} executions,{' '}
            {q(team, 'projects')} projects, {q(team, 'concurrency')} concurrency, {q(team, 'seats')}{' '}
            seats, SSO, audit export. Annual $490/yr.
          </li>
          <li>
            <strong>Enterprise</strong> — custom contracts and dedicated options. Contact sales.
          </li>
        </ul>

        <h3>Beta expectations</h3>
        <ul>
          <li>Sandbox checkout does not change catalog limits</li>
          <li>Shared staging may throttle abusive traffic without notice</li>
          <li>
            No contractual SLA during private beta — see <Link href="/terms">Terms</Link>
          </li>
        </ul>

        <p>
          Full cards: <Link href="/pricing">Pricing</Link>.
        </p>
      </Prose>
    </DocsShell>
  );
}
