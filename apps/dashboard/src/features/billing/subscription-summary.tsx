'use client';

import * as React from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatDate } from '@/lib/format';
import { CreditCard, Calendar, DollarSign, ArrowUpRight, CheckCircle2, ExternalLink } from 'lucide-react';
import { billingCopy } from '@/config/observe-manage';
import type { PlanCatalogItem, AccountSubscription, AccountUsageSummary } from './types';

interface SubscriptionSummaryProps {
  subscription?: AccountSubscription;
  activePlan?: PlanCatalogItem;
  usageSummary: AccountUsageSummary;
  onOpenPlans: () => void;
  onOpenSpendLimit: () => void;
  onManageBilling?: () => void;
  manageBillingPending?: boolean;
}

function centsToDisplay(cents?: number | null, interval = 'month') {
  if (cents == null || Number.isNaN(cents)) return 'Custom';
  if (cents === 0) return '$0 / month';
  return `$${(cents / 100).toFixed(0)} / ${interval}`;
}

export function SubscriptionSummary({
  subscription,
  activePlan,
  usageSummary,
  onOpenPlans,
  onOpenSpendLimit,
  onManageBilling,
  manageBillingPending,
}: SubscriptionSummaryProps) {
  const planName = activePlan?.displayName || subscription?.planCode?.toUpperCase() || 'Free';
  const price = activePlan?.prices?.[0];
  const priceDisplay = centsToDisplay(price?.amountCents, price?.interval);

  const renewsDate = subscription?.currentPeriodEnd
    ? formatDate(subscription.currentPeriodEnd)
    : usageSummary.periodEnd
      ? formatDate(usageSummary.periodEnd)
      : '—';

  const spendCapCents = subscription?.spendLimit?.monthlySpendCapCents;
  const spendMode = subscription?.spendLimit?.mode === 'hard_stop' ? 'Hard stop' : 'Alert only';

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-3 sm:flex-row sm:items-center sm:justify-between sm:p-3.5">
      {/* Plan Identity */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--joborc-radius-sm)] border border-border bg-surface-elevated text-fg">
          <CreditCard className="h-4.5 w-4.5 text-fg-secondary" />
        </div>

        <div className="min-w-0 space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-semibold text-fg sm:text-base">
              {planName} Plan
            </h2>
            <span className="font-mono text-xs text-fg-secondary">
              {priceDisplay}
            </span>
            <Badge variant="default" className="bg-brand/10 text-brand border-brand/20 font-mono text-[10px]">
              <CheckCircle2 className="mr-1 h-3 w-3" />
              {subscription?.status === 'active' || !subscription?.status
                ? billingCopy.summary.activeStatus
                : subscription.status}
            </Badge>
          </div>

          <p className="truncate text-xs text-fg-muted max-w-md sm:max-w-xl">
            {activePlan?.description ||
              'Standard developer subscription managing execution capacity, concurrency, and workspace limits.'}
          </p>
        </div>
      </div>

      {/* Meta & CTA */}
      <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2.5 pt-2 sm:pt-0 border-t border-border/50 sm:border-0">
        <div className="flex flex-wrap items-center gap-2 text-xs text-fg-muted">
          <span className="inline-flex items-center gap-1 rounded bg-surface-elevated px-2 py-0.5 font-mono text-[11px] text-fg-secondary border border-border">
            <Calendar className="h-3 w-3 text-fg-muted" />
            <span>Cycle: {renewsDate}</span>
            {usageSummary.daysRemaining != null ? (
              <span className="text-fg-muted">({usageSummary.daysRemaining}d left)</span>
            ) : null}
          </span>

          <span className="inline-flex items-center gap-1 rounded bg-surface-elevated px-2 py-0.5 font-mono text-[11px] text-fg-secondary border border-border">
            <DollarSign className="h-3 w-3 text-fg-muted" />
            <span>
              {spendCapCents != null ? `$${(spendCapCents / 100).toFixed(0)} (${spendMode})` : billingCopy.summary.uncapped}
            </span>
          </span>
        </div>

        <div className="flex items-center gap-2">
          {onManageBilling ? (
            <Button
              variant="outline"
              size="sm"
              onClick={onManageBilling}
              disabled={manageBillingPending}
              className="h-8 gap-1 px-3 text-xs font-medium"
            >
              <span>{billingCopy.actions.manageBilling}</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Button>
          ) : null}
          <Button
            variant="primary"
            size="sm"
            onClick={onOpenPlans}
            className="h-8 gap-1 px-3 text-xs font-medium"
          >
            <span>{billingCopy.actions.changePlan}</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
