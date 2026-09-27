'use client';

import * as React from 'react';
import { useState } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Check, Minus, ArrowRight, ShieldCheck, ChevronDown, ChevronUp } from 'lucide-react';
import { formatNumber } from '@/lib/format';
import { billingCopy } from '@/config/observe-manage';
import { cn } from '@/lib/utils';
import type { PlanCatalogItem } from './types';

interface PlanCatalogComparisonProps {
  catalog: PlanCatalogItem[];
  currentPlanCode: string;
  onSelectPlan: (planCode: string) => void;
}

function getPlanOrder(code: string): number {
  switch (code.toLowerCase()) {
    case 'free':
      return 1;
    case 'pro':
      return 2;
    case 'team':
      return 3;
    case 'enterprise':
      return 4;
    default:
      return 99;
  }
}

export function PlanCatalogComparison({
  catalog,
  currentPlanCode,
  onSelectPlan,
}: PlanCatalogComparisonProps) {
  const [showMatrix, setShowMatrix] = useState(false);

  const sortedPlans = [...catalog].sort(
    (a, b) => getPlanOrder(a.code) - getPlanOrder(b.code)
  );

  const currentOrder = getPlanOrder(currentPlanCode);

  return (
    <Card id="plans-section" className="border-border bg-surface">
      <CardHeader className="flex flex-col gap-2 border-b border-border pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="text-sm font-semibold tracking-tight text-fg sm:text-base">
            {billingCopy.plans.title}
          </CardTitle>
          <CardDescription className="text-xs text-fg-muted mt-0.5">
            {billingCopy.plans.description}
          </CardDescription>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowMatrix(!showMatrix)}
          className="h-8 text-xs font-mono"
        >
          {showMatrix ? (
            <>
              {billingCopy.actions.hideFeatures} <ChevronUp className="ml-1 h-3.5 w-3.5" />
            </>
          ) : (
            <>
              {billingCopy.actions.compareFeatures} <ChevronDown className="ml-1 h-3.5 w-3.5" />
            </>
          )}
        </Button>
      </CardHeader>

      <CardContent className="p-4 sm:p-5 space-y-6">
        {/* Plan Cards Grid — columns track plan count so cards fill the row */}
        <div
          className={cn(
            'grid gap-4',
            sortedPlans.length <= 1 && 'grid-cols-1',
            sortedPlans.length === 2 && 'grid-cols-1 md:grid-cols-2',
            sortedPlans.length === 3 && 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
            sortedPlans.length >= 4 && 'grid-cols-1 md:grid-cols-2 xl:grid-cols-4',
          )}
        >
          {sortedPlans.map((plan) => {
            const isCurrent = plan.code.toLowerCase() === currentPlanCode.toLowerCase();
            const planOrder = getPlanOrder(plan.code);
            const isUpgrade = planOrder > currentOrder;
            const isDowngrade = planOrder < currentOrder;

            const price =
              plan.prices?.find((p) => p.interval === 'month') ?? plan.prices?.[0];
            const priceText =
              price?.amountCents === 0
                ? '$0'
                : price?.amountCents != null
                  ? `$${(price.amountCents / 100).toFixed(0)}`
                  : '$0';
            const intervalText =
              price?.amountCents === 0 || !price ? '/ month' : `/${price.interval || 'month'}`;

            const execQuota =
              plan.includedQuotas.find((q) => q.dimension === 'executions')?.quantity ?? 25000;
            const projQuota =
              plan.includedQuotas.find((q) => q.dimension === 'projects')?.quantity ?? 1;
            const concurrencyQuota =
              plan.includedQuotas.find((q) => q.dimension === 'concurrency')?.quantity ?? 5;
            const retentionQuota =
              plan.includedQuotas.find((q) => q.dimension === 'retention_tier_days')?.quantity ?? 3;
            const seatsQuota =
              plan.includedQuotas.find((q) => q.dimension === 'seats')?.quantity ?? 1;

            return (
              <div
                key={plan.code}
                className={cn(
                  'relative flex flex-col justify-between rounded-[var(--joborc-radius-sm)] border p-4 transition-colors',
                  isCurrent
                    ? 'border-brand/40 bg-surface-elevated shadow-sm'
                    : 'border-border bg-surface-elevated/50 hover:border-border-hover'
                )}
              >
                {/* Active Plan Indicator */}
                {isCurrent ? (
                  <div className="absolute right-3 top-3">
                    <span className="flex items-center gap-1 rounded bg-brand/10 px-2 py-0.5 text-[10px] font-semibold font-mono text-brand border border-brand/20">
                      <ShieldCheck className="h-3 w-3" />
                      {billingCopy.plans.currentPlanBadge}
                    </span>
                  </div>
                ) : null}

                {/* Header */}
                <div className="space-y-3">
                  <div>
                    <h3 className="text-base font-bold text-fg">{plan.displayName}</h3>
                    <p className="mt-1 min-h-[32px] text-xs text-fg-muted leading-relaxed">
                      {plan.description || 'Infrastructure plan tailored for your job requirements.'}
                    </p>
                  </div>

                  {/* Price */}
                  <div className="border-y border-border py-2.5">
                    <div className="flex items-baseline gap-1 font-mono">
                      <span className="text-2xl font-bold tracking-tight text-fg">
                        {priceText}
                      </span>
                      <span className="text-xs text-fg-muted font-sans">{intervalText}</span>
                    </div>
                  </div>

                  {/* Limits Checklist */}
                  <div className="space-y-2 text-xs">
                    <div className="flex items-center gap-2 text-fg">
                      <Check className="h-3.5 w-3.5 text-brand shrink-0" />
                      <span>
                        <strong className="font-mono">{execQuota === -1 ? billingCopy.quotas.unlimited : formatNumber(execQuota)}</strong> executions/mo
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-fg">
                      <Check className="h-3.5 w-3.5 text-brand shrink-0" />
                      <span>
                        <strong className="font-mono">{projQuota === -1 ? billingCopy.quotas.unlimited : projQuota}</strong> {projQuota === 1 ? 'project' : 'projects'}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-fg">
                      <Check className="h-3.5 w-3.5 text-brand shrink-0" />
                      <span>
                        <strong className="font-mono">{concurrencyQuota === -1 ? billingCopy.quotas.unlimited : concurrencyQuota}</strong> concurrent workers
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-fg">
                      <Check className="h-3.5 w-3.5 text-brand shrink-0" />
                      <span>
                        <strong className="font-mono">{retentionQuota === -1 ? '365' : retentionQuota} days</strong> log retention
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-fg">
                      <Check className="h-3.5 w-3.5 text-brand shrink-0" />
                      <span>
                        <strong className="font-mono">{seatsQuota === -1 ? billingCopy.quotas.unlimited : seatsQuota}</strong> {seatsQuota === 1 ? 'seat' : 'seats'}
                      </span>
                    </div>

                    {plan.features?.workflows ? (
                      <div className="flex items-center gap-2 text-fg">
                        <Check className="h-3.5 w-3.5 text-brand shrink-0" />
                        <span>Workflows engine</span>
                      </div>
                    ) : null}

                    {plan.features?.sso ? (
                      <div className="flex items-center gap-2 text-fg">
                        <Check className="h-3.5 w-3.5 text-brand shrink-0" />
                        <span>SAML / SSO</span>
                      </div>
                    ) : null}
                  </div>
                </div>

                {/* CTA Action */}
                <div className="mt-5 pt-3">
                  {isCurrent ? (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled
                      className="w-full text-xs font-medium opacity-80 cursor-default h-8"
                    >
                      {billingCopy.plans.activePlanButton}
                    </Button>
                  ) : plan.code === 'enterprise' ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onSelectPlan(plan.code)}
                      className="w-full text-xs font-medium h-8"
                    >
                      {billingCopy.actions.contactSales}
                    </Button>
                  ) : (
                    <Button
                      variant={isUpgrade ? 'primary' : 'outline'}
                      size="sm"
                      onClick={() => onSelectPlan(plan.code)}
                      className="w-full text-xs font-medium h-8"
                    >
                      {isUpgrade ? (
                        <>
                          <span>{billingCopy.actions.upgrade} to {plan.displayName}</span>
                          <ArrowRight className="ml-1 h-3.5 w-3.5" />
                        </>
                      ) : (
                        <span>{billingCopy.actions.downgrade} to {plan.displayName}</span>
                      )}
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Extended Feature Comparison Matrix */}
        {showMatrix ? (
          <div className="overflow-x-auto rounded-[var(--joborc-radius-sm)] border border-border">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-surface-elevated font-medium text-fg">
                <tr>
                  <th className="p-3">Feature Category</th>
                  {sortedPlans.map((p) => (
                    <th key={p.code} className="p-3 font-mono">
                      {p.displayName}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border bg-surface">
                {/* Core Limits */}
                <tr className="bg-surface-elevated/40">
                  <td colSpan={sortedPlans.length + 1} className="p-2.5 font-semibold text-fg-secondary">
                    {billingCopy.plans.categories.coreLimits}
                  </td>
                </tr>
                <tr>
                  <td className="p-3 text-fg">Monthly Executions</td>
                  {sortedPlans.map((p) => {
                    const q = p.includedQuotas.find((x) => x.dimension === 'executions')?.quantity;
                    return (
                      <td key={p.code} className="p-3 font-mono text-fg-secondary">
                        {q === -1 ? billingCopy.quotas.unlimited : formatNumber(q ?? 0)}
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td className="p-3 text-fg">Concurrency Cap</td>
                  {sortedPlans.map((p) => {
                    const q = p.includedQuotas.find((x) => x.dimension === 'concurrency')?.quantity;
                    return (
                      <td key={p.code} className="p-3 font-mono text-fg-secondary">
                        {q === -1 ? 'Dedicated' : `${q} workers`}
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td className="p-3 text-fg">Projects Allowed</td>
                  {sortedPlans.map((p) => {
                    const q = p.includedQuotas.find((x) => x.dimension === 'projects')?.quantity;
                    return (
                      <td key={p.code} className="p-3 font-mono text-fg-secondary">
                        {q === -1 ? billingCopy.quotas.unlimited : q}
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td className="p-3 text-fg">Log & Metric Retention</td>
                  {sortedPlans.map((p) => {
                    const q = p.includedQuotas.find((x) => x.dimension === 'retention_tier_days')?.quantity;
                    return (
                      <td key={p.code} className="p-3 font-mono text-fg-secondary">
                        {q === -1 ? '365 days' : `${q} days`}
                      </td>
                    );
                  })}
                </tr>

                {/* Execution Capabilities */}
                <tr className="bg-surface-elevated/40">
                  <td colSpan={sortedPlans.length + 1} className="p-2.5 font-semibold text-fg-secondary">
                    {billingCopy.plans.categories.capabilities}
                  </td>
                </tr>
                <tr>
                  <td className="p-3 text-fg">Cron Scheduler</td>
                  {sortedPlans.map((p) => {
                    const q = p.includedQuotas.find((x) => x.dimension === 'schedules')?.quantity;
                    return (
                      <td key={p.code} className="p-3 font-mono text-fg-secondary">
                        {q === -1 ? billingCopy.quotas.unlimited : `${q} schedules`}
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td className="p-3 text-fg">Workflows & DAGs</td>
                  {sortedPlans.map((p) => (
                    <td key={p.code} className="p-3">
                      {p.features?.workflows ? (
                        <Check className="h-4 w-4 text-brand" />
                      ) : (
                        <Minus className="h-4 w-4 text-fg-muted" />
                      )}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 text-fg">Overage Billing Option</td>
                  {sortedPlans.map((p) => (
                    <td key={p.code} className="p-3">
                      {p.allowsOverage ? (
                        <Check className="h-4 w-4 text-brand" />
                      ) : (
                        <Minus className="h-4 w-4 text-fg-muted" />
                      )}
                    </td>
                  ))}
                </tr>

                {/* Security & Team */}
                <tr className="bg-surface-elevated/40">
                  <td colSpan={sortedPlans.length + 1} className="p-2.5 font-semibold text-fg-secondary">
                    {billingCopy.plans.categories.teamEnterprise}
                  </td>
                </tr>
                <tr>
                  <td className="p-3 text-fg">SAML / Single Sign-On</td>
                  {sortedPlans.map((p) => (
                    <td key={p.code} className="p-3">
                      {p.features?.sso ? (
                        <Check className="h-4 w-4 text-brand" />
                      ) : (
                        <Minus className="h-4 w-4 text-fg-muted" />
                      )}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 text-fg">Audit Log Exports</td>
                  {sortedPlans.map((p) => (
                    <td key={p.code} className="p-3">
                      {p.features?.audit_export ? (
                        <Check className="h-4 w-4 text-brand" />
                      ) : (
                        <Minus className="h-4 w-4 text-fg-muted" />
                      )}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 text-fg">Support Level</td>
                  {sortedPlans.map((p) => (
                    <td key={p.code} className="p-3 text-fg-secondary">
                      {p.code === 'enterprise'
                        ? '24/7 Dedicated SLA'
                        : p.code === 'team'
                          ? 'Priority support'
                          : 'Community / Standard'}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
