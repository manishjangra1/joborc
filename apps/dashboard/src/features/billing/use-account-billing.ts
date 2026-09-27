'use client';

import { useMemo, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTenant } from '@/components/providers/tenant-provider';
import { billingApi, orgsApi, ApiError } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';
import { TABLE_CONFIG } from '@/config/table';
import { openPaddleCheckout } from './paddle-client';
import type {
  PlanCatalogItem,
  AccountSubscription,
  AccountUsageSummary,
  InvoiceItem,
  OrganizationSummary,
  BillingAccountDetails,
  QuotaMetric,
  SpendLimitConfig,
} from './types';

function isPaidPlan(plan?: PlanCatalogItem | null): boolean {
  if (!plan) return false;
  if (plan.code.toLowerCase() === 'free') return false;
  const amount = plan.prices?.[0]?.amountCents ?? 0;
  return amount > 0 || plan.code.toLowerCase() !== 'free';
}

function defaultCheckoutSuccessUrl(): string {
  if (typeof window === 'undefined') return '/app/billing?checkout=success';
  const url = new URL(window.location.href);
  url.searchParams.set('checkout', 'success');
  // Prefer canonical billing path when on settings alias
  if (!url.pathname.includes('/billing')) {
    return `${window.location.origin}/app/billing?checkout=success`;
  }
  return url.toString();
}

export function useAccountBilling() {
  const { user, organizations: tenantOrgs, activeOrg, isLoading: tenantLoading, refresh: refreshTenant } = useTenant();
  const queryClient = useQueryClient();

  // Primary organization ID for billing mutations / API synchronization
  const primaryOrgId = useMemo(() => {
    return activeOrg?.id || (tenantOrgs.length > 0 ? tenantOrgs[0].id : undefined);
  }, [activeOrg?.id, tenantOrgs]);

  // 1. Fetch user's organizations and projects breakdown (parallelized and deduplicated)
  const orgIdsKey = tenantOrgs.map((o) => o.id).join(',');

  const orgsWithProjectsQuery = useQuery({
    queryKey: queryKeys.billing.accountOrgs(orgIdsKey),
    queryFn: async (): Promise<OrganizationSummary[]> => {
      if (tenantOrgs.length === 0) return [];
      return Promise.all(
        tenantOrgs.map(async (org) => {
          try {
            const projs = await orgsApi.getProjects(org.id);
            return {
              id: org.id,
              name: org.name,
              slug: org.slug,
              role: org.role,
              projectCount: projs.length,
              projects: projs.map((p) => ({ id: p.id, name: p.name, slug: p.slug })),
            };
          } catch {
            return {
              id: org.id,
              name: org.name,
              slug: org.slug,
              role: org.role,
              projectCount: 0,
              projects: [],
            };
          }
        })
      );
    },
    enabled: !tenantLoading && tenantOrgs.length > 0,
    staleTime: TABLE_CONFIG.billingStaleTimeMs,
  });

  const organizations = orgsWithProjectsQuery.data ?? tenantOrgs.map((o) => ({
    id: o.id,
    name: o.name,
    slug: o.slug,
    role: o.role,
    projectCount: 0,
    projects: [],
  }));

  const totalProjects = useMemo(() => {
    return organizations.reduce((acc, org) => acc + org.projectCount, 0);
  }, [organizations]);

  // 2. Fetch Pricing Catalog (Canonical Plan Source of Truth)
  const catalogQuery = useQuery({
    queryKey: queryKeys.billing.catalog(),
    queryFn: async (): Promise<PlanCatalogItem[]> => {
      const res = (await billingApi.getCatalog()) as { plans?: PlanCatalogItem[] } | unknown[];
      if (res && typeof res === 'object' && Array.isArray((res as { plans?: unknown }).plans)) {
        return (res as { plans: PlanCatalogItem[] }).plans;
      }
      if (Array.isArray(res)) {
        return res as PlanCatalogItem[];
      }
      return [];
    },
    staleTime: TABLE_CONFIG.billingCatalogStaleTimeMs,
  });

  // 3. Fetch Subscription for Billing Account
  const subscriptionQuery = useQuery({
    queryKey: queryKeys.billing.subscription(primaryOrgId!),
    enabled: Boolean(primaryOrgId),
    queryFn: async (): Promise<AccountSubscription> => {
      const res = await billingApi.getSubscription(primaryOrgId!);
      return res as unknown as AccountSubscription;
    },
    staleTime: TABLE_CONFIG.billingUsageStaleTimeMs,
  });

  // 4. Fetch Usage for Billing Account
  const usageQuery = useQuery({
    queryKey: queryKeys.billing.usage(primaryOrgId!),
    enabled: Boolean(primaryOrgId),
    queryFn: async () => {
      return (await billingApi.getUsage(primaryOrgId!)) as {
        periodStart?: string;
        periodEnd?: string;
        executions?: {
          used?: number;
          included?: number;
          remaining?: number;
          overage?: number;
        };
        seats?: { included?: number; used?: number };
      };
    },
    staleTime: TABLE_CONFIG.billingUsageStaleTimeMs,
  });

  // 5. Fetch Invoices for Billing Account
  const invoicesQuery = useQuery({
    queryKey: queryKeys.billing.invoices(primaryOrgId!),
    enabled: Boolean(primaryOrgId),
    queryFn: async (): Promise<InvoiceItem[]> => {
      if (!primaryOrgId) return [];
      const res = await billingApi.listInvoices(primaryOrgId);
      return (res || []) as InvoiceItem[];
    },
    staleTime: TABLE_CONFIG.billingUsageStaleTimeMs,
  });

  const catalog = useMemo(() => catalogQuery.data ?? [], [catalogQuery.data]);
  const subscription = subscriptionQuery.data;
  const rawUsage = usageQuery.data;

  // Active Plan from Catalog
  const activePlan = useMemo(() => {
    const code = subscription?.planCode || 'free';
    return catalog.find((p) => p.code.toLowerCase() === code.toLowerCase()) || catalog[0];
  }, [catalog, subscription?.planCode]);

  // Compute Days Remaining in Period
  const daysRemaining = useMemo(() => {
    if (!subscription?.currentPeriodEnd && !rawUsage?.periodEnd) return undefined;
    const endStr = subscription?.currentPeriodEnd || rawUsage?.periodEnd;
    if (!endStr) return undefined;
    const endDate = new Date(endStr);
    const now = new Date();
    const diffTime = endDate.getTime() - now.getTime();
    return Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
  }, [subscription?.currentPeriodEnd, rawUsage?.periodEnd]);

  // Aggregate Quotas & Consumption
  const usageSummary: AccountUsageSummary = useMemo(() => {
    const includedExec =
      rawUsage?.executions?.included ??
      activePlan?.includedQuotas.find((q) => q.dimension === 'executions')?.quantity ??
      25000;
    const usedExec = rawUsage?.executions?.used ?? 0;
    const remainingExec = rawUsage?.executions?.remaining ?? Math.max(0, includedExec - usedExec);
    const overageExec = rawUsage?.executions?.overage ?? Math.max(0, usedExec - includedExec);

    const projectLimit =
      activePlan?.includedQuotas.find((q) => q.dimension === 'projects')?.quantity ?? 1;
    const concurrencyLimit =
      activePlan?.includedQuotas.find((q) => q.dimension === 'concurrency')?.quantity ?? 5;
    const scheduleLimit =
      activePlan?.includedQuotas.find((q) => q.dimension === 'schedules')?.quantity ?? 5;
    const seatLimit =
      rawUsage?.seats?.included ??
      activePlan?.includedQuotas.find((q) => q.dimension === 'seats')?.quantity ??
      1;
    const usedSeats = rawUsage?.seats?.used ?? 1;

    const quotas: QuotaMetric[] = [
      {
        dimension: 'executions',
        label: 'Executions',
        used: usedExec,
        included: includedExec,
        unit: 'executions',
        unlimited: includedExec === -1,
      },
      {
        dimension: 'projects',
        label: 'Projects',
        used: totalProjects,
        included: projectLimit,
        unit: 'projects',
        unlimited: projectLimit === -1,
      },
      {
        dimension: 'organizations',
        label: 'Organizations',
        used: organizations.length,
        included: activePlan?.code === 'team' ? 10 : activePlan?.code === 'pro' ? 5 : 1,
        unit: 'organizations',
        unlimited: activePlan?.code === 'enterprise',
      },
      {
        dimension: 'concurrency',
        label: 'Max Concurrency',
        used: Math.min(concurrencyLimit, 1),
        included: concurrencyLimit,
        unit: 'workers',
        unlimited: concurrencyLimit === -1,
      },
      {
        dimension: 'schedules',
        label: 'Schedules',
        used: 0,
        included: scheduleLimit,
        unit: 'schedules',
        unlimited: scheduleLimit === -1,
      },
      {
        dimension: 'seats',
        label: 'Seats',
        used: usedSeats,
        included: seatLimit,
        unit: 'members',
        unlimited: seatLimit === -1,
      },
    ];

    return {
      periodStart: subscription?.currentPeriodStart || rawUsage?.periodStart,
      periodEnd: subscription?.currentPeriodEnd || rawUsage?.periodEnd,
      daysRemaining,
      executions: {
        used: usedExec,
        included: includedExec,
        remaining: remainingExec,
        overage: overageExec,
      },
      quotas,
    };
  }, [rawUsage, activePlan, totalProjects, organizations.length, subscription, daysRemaining]);

  // Account Details
  const accountDetails: BillingAccountDetails = useMemo(() => {
    const name = user?.displayName || user?.email?.split('@')[0] || 'Personal Account';
    return {
      id: user?.id || 'account',
      name: name.endsWith('Account') ? name : `${name} Account`,
      email: user?.email || '',
      totalOrganizations: organizations.length,
      totalProjects,
    };
  }, [user, organizations.length, totalProjects]);

  const invalidateBilling = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.billing.subscriptionAll() });
    void queryClient.invalidateQueries({ queryKey: queryKeys.billing.usageAll() });
    void queryClient.invalidateQueries({ queryKey: queryKeys.billing.invoicesAll() });
  }, [queryClient]);

  // Free / local plan changes only (paid upgrades go through Paddle checkout)
  const planChangeMutation = useMutation({
    mutationFn: async (targetPlanCode: string) => {
      if (!primaryOrgId) throw new ApiError('Billing account context missing', 400);
      const plan = catalog.find((p) => p.code === targetPlanCode);
      if (isPaidPlan(plan)) {
        throw new ApiError('Paid plan changes require Paddle checkout', 400, {
          title: 'Checkout required',
          detail: 'Paid plan changes require Paddle checkout',
          code: 'JOBORC-BILLING-CHECKOUT_REQUIRED',
        });
      }
      return billingApi.changePlan(
        primaryOrgId,
        {
          targetPlanCode,
          targetPlanVersion: plan?.version ?? 1,
          target_plan_code: targetPlanCode,
          target_plan_version: plan?.version ?? 1,
        },
        crypto.randomUUID(),
      );
    },
    onSuccess: () => {
      invalidateBilling();
    },
  });

  const checkoutMutation = useMutation({
    mutationFn: async (input: {
      targetPlanCode: string;
      billingInterval?: 'month' | 'year';
      successUrl?: string;
    }) => {
      if (!primaryOrgId) throw new ApiError('Billing account context missing', 400);
      const plan = catalog.find((p) => p.code === input.targetPlanCode);
      if (!isPaidPlan(plan)) {
        throw new ApiError('Checkout is only available for paid plans', 400);
      }

      const interval =
        input.billingInterval ??
        ((plan?.prices?.[0]?.interval === 'year' ? 'year' : 'month') as 'month' | 'year');
      const successUrl = input.successUrl ?? defaultCheckoutSuccessUrl();

      const session = await billingApi.createCheckout(primaryOrgId, {
        targetPlanCode: input.targetPlanCode,
        billingInterval: interval,
        successUrl,
        target_plan_code: input.targetPlanCode,
        billing_interval: interval,
        success_url: successUrl,
        customerEmail: user?.email,
        customer_email: user?.email,
      });

      await openPaddleCheckout({
        transactionId: session.transactionId,
        checkoutUrl: session.checkoutUrl,
        successUrl,
      });

      return session;
    },
  });

  const portalMutation = useMutation({
    mutationFn: async () => {
      if (!primaryOrgId) throw new ApiError('Billing account context missing', 400);
      const returnUrl =
        typeof window !== 'undefined'
          ? `${window.location.origin}/app/billing`
          : '/app/billing';
      const { portalUrl } = await billingApi.createPortal(primaryOrgId, {
        returnUrl,
        return_url: returnUrl,
      });
      if (!portalUrl) {
        throw new ApiError('Customer portal URL missing from API response', 500);
      }
      window.location.assign(portalUrl);
      return portalUrl;
    },
  });

  /**
   * Upgrade to paid → Paddle checkout overlay.
   * Downgrade / switch to free → local plan-change.
   */
  const confirmPlanChange = useCallback(
    async (targetPlanCode: string) => {
      const plan = catalog.find((p) => p.code === targetPlanCode);
      if (isPaidPlan(plan)) {
        await checkoutMutation.mutateAsync({ targetPlanCode });
        return;
      }
      await planChangeMutation.mutateAsync(targetPlanCode);
    },
    [catalog, checkoutMutation, planChangeMutation],
  );

  const openCustomerPortal = useCallback(async () => {
    await portalMutation.mutateAsync();
  }, [portalMutation]);

  const spendLimitMutation = useMutation({
    mutationFn: async (config: SpendLimitConfig) => {
      if (!primaryOrgId) throw new ApiError('Billing account context missing', 400);
      return billingApi.setSpendLimit(primaryOrgId, {
        amountCents: config.monthlySpendCapCents,
        mode: config.mode || 'alert_only',
        overageEnabled: config.overageEnabled ?? true,
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.billing.subscriptionAll() });
    },
  });

  const previewInvoice = useCallback(
    async (targetPlanCode: string) => {
      if (!primaryOrgId) throw new ApiError('Billing account context missing', 400);
      return (await billingApi.preview(primaryOrgId, {
        target_plan_code: targetPlanCode,
        targetPlanCode,
      })) as {
        estimatedTotalCents?: number;
        currency?: string;
        lineItems?: Array<{ description?: string; amountCents?: number }>;
      };
    },
    [primaryOrgId],
  );

  const refetchAll = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.billing.accountOrgsAll() });
    void queryClient.invalidateQueries({ queryKey: queryKeys.billing.catalog() });
    void queryClient.invalidateQueries({ queryKey: queryKeys.billing.subscriptionAll() });
    void queryClient.invalidateQueries({ queryKey: queryKeys.billing.usageAll() });
    void queryClient.invalidateQueries({ queryKey: queryKeys.billing.invoicesAll() });
    void refreshTenant();
  }, [queryClient, refreshTenant]);

  const isLoading =
    tenantLoading ||
    catalogQuery.isLoading ||
    (Boolean(primaryOrgId) && (subscriptionQuery.isLoading || usageQuery.isLoading)) ||
    (tenantOrgs.length > 0 && orgsWithProjectsQuery.isLoading);

  const isError =
    !tenantLoading && catalogQuery.isError && subscriptionQuery.isError;

  const errorMessage =
    catalogQuery.error instanceof ApiError
      ? catalogQuery.error.userMessage
      : subscriptionQuery.error instanceof ApiError
      ? subscriptionQuery.error.userMessage
      : 'Failed to load billing account data';

  return {
    accountDetails,
    subscription,
    activePlan,
    catalog,
    usageSummary,
    organizations,
    invoices: invoicesQuery.data ?? [],
    invoicesLoading: invoicesQuery.isLoading,
    isLoading,
    isError,
    errorMessage,
    refetchAll,
    planChangeMutation,
    checkoutMutation,
    portalMutation,
    confirmPlanChange,
    openCustomerPortal,
    spendLimitMutation,
    previewInvoice,
  };
}
