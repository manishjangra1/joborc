'use client';

import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatNumber, formatDate } from '@/lib/format';
import { Zap, Calendar, ArrowUpRight, DollarSign, CheckCircle2 } from 'lucide-react';
import type { PlanCatalogItem, AccountSubscription, AccountUsageSummary } from './types';

interface SubscriptionSummaryProps {
  subscription?: AccountSubscription;
  activePlan?: PlanCatalogItem;
  usageSummary: AccountUsageSummary;
  onOpenPlans: () => void;
  onOpenSpendLimit: () => void;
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
  const overageEnabled = subscription?.spendLimit?.overageEnabled ?? activePlan?.allowsOverage;

  return (
    <Card className="relative overflow-hidden border-border bg-surface">
      {/* Subtle brand accent line */}
      <div className="absolute left-0 top-0 h-full w-[3px] bg-brand" />

      <CardContent className="p-4 sm:p-5">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          {/* Plan Info */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-fg-muted">
                Current Subscription
              </span>
              <Badge variant="default" className="bg-brand/10 text-brand border-brand/20 font-medium">
                <CheckCircle2 className="mr-1 h-3 w-3" />
                {subscription?.status === 'active' || !subscription?.status ? 'Active' : subscription.status}
              </Badge>
              {activePlan?.allowsOverage ? (
                <span className="text-[11px] text-fg-muted">
                  · Overage allowed
                </span>
              ) : null}
            </div>

            <div className="flex flex-wrap items-baseline gap-3">
              <h2 className="text-2xl font-bold tracking-tight text-fg">{planName}</h2>
              <span className="text-sm font-medium text-fg-secondary">{priceDisplay}</span>
            </div>

            <p className="max-w-xl text-xs text-fg-secondary">
              {activePlan?.description ||
                'Standard developer subscription managing execution capacity, concurrency, and workspace limits.'}
            </p>
          </div>

          {/* Quick Details & Actions */}
          <div className="flex flex-col gap-3 rounded-[var(--jobinn-radius-sm)] border border-border bg-surface-elevated p-3.5 sm:min-w-[280px]">
            <div className="flex items-center justify-between gap-4 text-xs">
              <span className="flex items-center gap-1.5 text-fg-muted">
                <Calendar className="h-3.5 w-3.5 text-fg-muted" />
                Billing cycle:
              </span>
              <span className="font-mono text-fg">{renewsDate}</span>
            </div>

            <div className="flex items-center justify-between gap-4 text-xs">
              <span className="flex items-center gap-1.5 text-fg-muted">
                <Zap className="h-3.5 w-3.5 text-fg-muted" />
                Resets in:
              </span>
              <span className="font-medium text-fg">
                {usageSummary.daysRemaining != null
                  ? `${usageSummary.daysRemaining} days`
                  : '—'}
              </span>
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-border pt-2 text-xs">
              <span className="flex items-center gap-1.5 text-fg-muted">
                <DollarSign className="h-3.5 w-3.5 text-fg-muted" />
                Spend limit:
              </span>
              <span className="font-medium text-fg">
                {spendCapCents != null ? `$${(spendCapCents / 100).toFixed(0)} (${spendMode})` : 'Uncapped'}
              </span>
            </div>

            <div className="mt-1 flex items-center gap-2 pt-1">
              <Button
                variant="primary"
                size="sm"
                onClick={onOpenPlans}
                className="w-full text-xs font-medium"
              >
                Change plan
                <ArrowUpRight className="ml-1 h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
