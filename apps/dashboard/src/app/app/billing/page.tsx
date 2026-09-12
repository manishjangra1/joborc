'use client';

import React, { useState } from 'react';
import { PageFrame } from '@jobinn/ui';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertCircle, Loader2 } from 'lucide-react';
import { useAccountBilling } from '@/features/billing/use-account-billing';
import { BillingHeader } from '@/features/billing/billing-header';
import { SubscriptionSummary } from '@/features/billing/subscription-summary';
import { UsageQuotas } from '@/features/billing/usage-quotas';
import { PlanCatalogComparison } from '@/features/billing/plan-catalog-comparison';
import { OrganizationsBreakdown } from '@/features/billing/organizations-breakdown';
import { InvoicesTable } from '@/features/billing/invoices-table';
import { PlanChangeDialog } from '@/features/billing/plan-change-dialog';
import { SpendLimitDialog } from '@/features/billing/spend-limit-dialog';
import type { PlanCatalogItem, SpendLimitConfig } from '@/features/billing/types';

export default function BillingPage() {
  const {
    accountDetails,
    subscription,
    activePlan,
    catalog,
    usageSummary,
    organizations,
    invoices,
    invoicesLoading,
    isLoading,
    isError,
    errorMessage,
    refetchAll,
    planChangeMutation,
    spendLimitMutation,
    previewInvoice,
  } = useAccountBilling();

  const [selectedTargetPlan, setSelectedTargetPlan] = useState<PlanCatalogItem | null>(null);
  const [isSpendLimitOpen, setIsSpendLimitOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    refetchAll();
    setTimeout(() => setIsRefreshing(false), 600);
  };

  const handleOpenPlans = () => {
    const el = document.getElementById('plans-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleSelectPlan = (planCode: string) => {
    const plan = catalog.find((p) => p.code.toLowerCase() === planCode.toLowerCase());
    if (plan) {
      setSelectedTargetPlan(plan);
    }
  };

  const handleConfirmPlanChange = async (targetPlanCode: string) => {
    await planChangeMutation.mutateAsync(targetPlanCode);
  };

  const handleSaveSpendLimit = async (config: SpendLimitConfig) => {
    await spendLimitMutation.mutateAsync(config);
  };

  return (
    <PageFrame
      title="Billing"
      description="Plans, usage, quotas, and invoices for your billing account."
      breadcrumbs={[
        { label: 'Home', href: '/app' },
        { label: 'Settings', href: '/app/settings' },
        { label: 'Billing' },
      ]}
      className="space-y-6"
    >
      {/* Account Header */}
      <BillingHeader
        account={accountDetails}
        isRefreshing={isRefreshing}
        onRefresh={handleRefresh}
        onOpenSpendLimit={() => setIsSpendLimitOpen(true)}
      />

      {/* Loading Skeleton State */}
      {isLoading ? (
        <div className="space-y-6">
          <div className="h-36 w-full animate-pulse rounded-[var(--jobinn-radius-sm)] border border-border bg-surface" />
          <div className="h-64 w-full animate-pulse rounded-[var(--jobinn-radius-sm)] border border-border bg-surface" />
          <div className="grid gap-4 md:grid-cols-4">
            <div className="h-80 animate-pulse rounded-[var(--jobinn-radius-sm)] border border-border bg-surface" />
            <div className="h-80 animate-pulse rounded-[var(--jobinn-radius-sm)] border border-border bg-surface" />
            <div className="h-80 animate-pulse rounded-[var(--jobinn-radius-sm)] border border-border bg-surface" />
            <div className="h-80 animate-pulse rounded-[var(--jobinn-radius-sm)] border border-border bg-surface" />
          </div>
        </div>
      ) : isError ? (
        <Card className="border-danger/20 bg-danger/5">
          <CardContent className="flex flex-col items-center justify-center p-8 text-center space-y-3">
            <AlertCircle className="h-8 w-8 text-danger" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-fg">Unable to load billing data</p>
              <p className="text-xs text-fg-muted">{errorMessage}</p>
            </div>
            <Button variant="outline" size="sm" onClick={handleRefresh}>
              Try again
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Active Subscription Summary */}
          <SubscriptionSummary
            subscription={subscription}
            activePlan={activePlan}
            usageSummary={usageSummary}
            onOpenPlans={handleOpenPlans}
            onOpenSpendLimit={() => setIsSpendLimitOpen(true)}
          />

          {/* Usage & Quotas */}
          <UsageQuotas usageSummary={usageSummary} />

          {/* Plan Catalog & Comparison */}
          <PlanCatalogComparison
            catalog={catalog}
            currentPlanCode={subscription?.planCode || 'free'}
            onSelectPlan={handleSelectPlan}
          />

          {/* Organizations Breakdown & Invoices Grid */}
          <div className="grid gap-6 lg:grid-cols-2">
            <OrganizationsBreakdown
              organizations={organizations}
              totalProjects={accountDetails.totalProjects}
            />

            <InvoicesTable
              invoices={invoices}
              isLoading={invoicesLoading}
            />
          </div>
        </div>
      )}

      {/* Plan Upgrade / Downgrade Confirmation Dialog */}
      <PlanChangeDialog
        open={Boolean(selectedTargetPlan)}
        onClose={() => setSelectedTargetPlan(null)}
        targetPlan={selectedTargetPlan || undefined}
        currentPlan={activePlan}
        currentProjectsCount={accountDetails.totalProjects}
        onConfirm={handleConfirmPlanChange}
        previewFetcher={previewInvoice}
      />

      {/* Spend Limit Controls Dialog */}
      <SpendLimitDialog
        open={isSpendLimitOpen}
        onClose={() => setIsSpendLimitOpen(false)}
        currentSpendLimit={subscription?.spendLimit}
        onSave={handleSaveSpendLimit}
      />
    </PageFrame>
  );
}
