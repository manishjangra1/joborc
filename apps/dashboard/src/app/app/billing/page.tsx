'use client';

import * as React from 'react';
import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertCircle } from 'lucide-react';
import {
  BillingHeader,
  SubscriptionSummary,
  UsageQuotas,
  PlanCatalogComparison,
  OrganizationsBreakdown,
  InvoicesTable,
  PlanChangeDialog,
  SpendLimitDialog,
  useAccountBilling,
  type PlanCatalogItem,
  type SpendLimitConfig,
} from '@/features/billing';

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

  // Loading Skeleton State (Standardized)
  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between pb-3 border-b border-border/80">
          <div className="space-y-1">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-6 w-32" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-8 w-20" />
            <Skeleton className="h-8 w-28" />
          </div>
        </div>
        <Skeleton className="h-36 w-full rounded-lg" />
        <Skeleton className="h-64 w-full rounded-lg" />
        <div className="grid gap-4 md:grid-cols-4">
          <Skeleton className="h-80 w-full rounded-lg" />
          <Skeleton className="h-80 w-full rounded-lg" />
          <Skeleton className="h-80 w-full rounded-lg" />
          <Skeleton className="h-80 w-full rounded-lg" />
        </div>
      </div>
    );
  }

  // Error State
  if (isError) {
    return (
      <div className="space-y-6">
        <BillingHeader
          account={accountDetails}
          isRefreshing={isRefreshing}
          onRefresh={handleRefresh}
          onOpenSpendLimit={() => setIsSpendLimitOpen(true)}
        />
        <Card className="border-danger/20 bg-danger/5">
          <CardContent className="flex flex-col items-center justify-center p-8 text-center space-y-3">
            <AlertCircle className="h-8 w-8 text-danger" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-fg">Unable to load billing data</p>
              <p className="text-xs text-fg-muted font-mono">{errorMessage}</p>
            </div>
            <Button variant="outline" size="sm" onClick={handleRefresh}>
              Try again
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Standardized Single Page Header */}
      <BillingHeader
        account={accountDetails}
        isRefreshing={isRefreshing}
        onRefresh={handleRefresh}
        onOpenSpendLimit={() => setIsSpendLimitOpen(true)}
      />

      {/* 1. Active Subscription Summary */}
      <SubscriptionSummary
        subscription={subscription}
        activePlan={activePlan}
        usageSummary={usageSummary}
        onOpenPlans={handleOpenPlans}
        onOpenSpendLimit={() => setIsSpendLimitOpen(true)}
      />

      {/* 2. Usage & Quotas Consumption */}
      <UsageQuotas usageSummary={usageSummary} />

      {/* 3. Plan Catalog & Feature Comparison */}
      <PlanCatalogComparison
        catalog={catalog}
        currentPlanCode={subscription?.planCode || 'free'}
        onSelectPlan={handleSelectPlan}
      />

      {/* 4. Organizations Breakdown & Invoices Grid */}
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
    </div>
  );
}
