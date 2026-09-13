'use client';

import * as React from 'react';
import { Suspense, useState, useEffect } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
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

function BillingPageInner() {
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
    confirmPlanChange,
    openCustomerPortal,
    portalMutation,
    spendLimitMutation,
    previewInvoice,
  } = useAccountBilling();

  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const [selectedTargetPlan, setSelectedTargetPlan] = useState<PlanCatalogItem | null>(null);
  const [isSpendLimitOpen, setIsSpendLimitOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [checkoutSuccessBanner, setCheckoutSuccessBanner] = useState(false);
  const [portalError, setPortalError] = useState<string | null>(null);

  // Handle Paddle success return URL (?checkout=success)
  useEffect(() => {
    const checkout = searchParams.get('checkout');
    if (checkout !== 'success') return;

    setCheckoutSuccessBanner(true);
    refetchAll();

    const next = new URLSearchParams(searchParams.toString());
    next.delete('checkout');
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [searchParams, router, pathname, refetchAll]);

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
    await confirmPlanChange(targetPlanCode);
  };

  const handleManageBilling = async () => {
    setPortalError(null);
    try {
      await openCustomerPortal();
    } catch (err: unknown) {
      setPortalError(err instanceof Error ? err.message : 'Failed to open customer portal');
    }
  };

  const handleSaveSpendLimit = async (config: SpendLimitConfig) => {
    await spendLimitMutation.mutateAsync(config);
  };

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

  if (isError) {
    return (
      <div className="space-y-6">
        <BillingHeader
          account={accountDetails}
          isRefreshing={isRefreshing}
          onRefresh={handleRefresh}
          onOpenSpendLimit={() => setIsSpendLimitOpen(true)}
          onManageBilling={handleManageBilling}
          manageBillingPending={portalMutation.isPending}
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
      <BillingHeader
        account={accountDetails}
        isRefreshing={isRefreshing}
        onRefresh={handleRefresh}
        onOpenSpendLimit={() => setIsSpendLimitOpen(true)}
        onManageBilling={handleManageBilling}
        manageBillingPending={portalMutation.isPending}
      />

      {checkoutSuccessBanner ? (
        <div className="flex items-center gap-2 rounded-lg border border-brand/30 bg-brand/10 px-3 py-2.5 text-xs text-fg">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-brand" />
          <span>
            Payment received. Your subscription will update shortly once Paddle confirms the
            transaction.
          </span>
          <Button
            variant="ghost"
            size="sm"
            className="ml-auto h-7 text-xs"
            onClick={() => setCheckoutSuccessBanner(false)}
          >
            Dismiss
          </Button>
        </div>
      ) : null}

      {portalError ? (
        <div className="flex items-center gap-2 rounded-lg border border-danger/20 bg-danger/10 px-3 py-2.5 text-xs text-danger font-mono">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{portalError}</span>
        </div>
      ) : null}

      <SubscriptionSummary
        subscription={subscription}
        activePlan={activePlan}
        usageSummary={usageSummary}
        onOpenPlans={handleOpenPlans}
        onOpenSpendLimit={() => setIsSpendLimitOpen(true)}
        onManageBilling={handleManageBilling}
        manageBillingPending={portalMutation.isPending}
      />

      <UsageQuotas usageSummary={usageSummary} />

      <PlanCatalogComparison
        catalog={catalog}
        currentPlanCode={subscription?.planCode || 'free'}
        onSelectPlan={handleSelectPlan}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <OrganizationsBreakdown
          organizations={organizations}
          totalProjects={accountDetails.totalProjects}
        />

        <InvoicesTable invoices={invoices} isLoading={invoicesLoading} />
      </div>

      <PlanChangeDialog
        open={Boolean(selectedTargetPlan)}
        onClose={() => setSelectedTargetPlan(null)}
        targetPlan={selectedTargetPlan || undefined}
        currentPlan={activePlan}
        currentProjectsCount={accountDetails.totalProjects}
        onConfirm={handleConfirmPlanChange}
        previewFetcher={previewInvoice}
      />

      <SpendLimitDialog
        open={isSpendLimitOpen}
        onClose={() => setIsSpendLimitOpen(false)}
        currentSpendLimit={subscription?.spendLimit}
        onSave={handleSaveSpendLimit}
      />
    </div>
  );
}

export default function BillingPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-36 w-full rounded-lg" />
          <Skeleton className="h-64 w-full rounded-lg" />
        </div>
      }
    >
      <BillingPageInner />
    </Suspense>
  );
}
