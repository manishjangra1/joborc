'use client';

import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PageFrame } from '@jobinn/ui';
import { MetricCard } from '@/components/ui/metric-card';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { EmptyState } from '@/components/ui/empty-state';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { pageCopy } from '@/config/copy';
import { ApiError, billingApi } from '@/lib/api';
import { useTenant } from '@/components/providers/tenant-provider';
import { formatNumber, formatRelativeTime } from '@/lib/format';
import { CreditCard, Loader2, RefreshCw } from 'lucide-react';

type Subscription = {
  planCode?: string;
  planVersion?: number;
  status?: string;
  currentPeriodStart?: string;
  currentPeriodEnd?: string;
  spendLimit?: {
    monthlySpendCapCents?: number | null;
    mode?: string;
    overageEnabled?: boolean;
  } | null;
};

type PlanItem = {
  code: string;
  version: number;
  displayName?: string;
  tier?: string;
  description?: string | null;
};

type Usage = {
  planCode?: string;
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

type Invoice = {
  id: string;
  status?: string;
  totalCents?: number;
  currency?: string;
  periodStart?: string;
  periodEnd?: string;
  hostedInvoiceUrl?: string | null;
  createdAt?: string;
};

function centsToDollars(cents?: number | null) {
  if (cents == null || Number.isNaN(cents)) return '—';
  return `$${(cents / 100).toFixed(2)}`;
}

export default function BillingPage() {
  const { activeOrg, isLoading: tenantLoading } = useTenant();
  const queryClient = useQueryClient();
  const orgId = activeOrg?.id;

  const [spendLimitDollars, setSpendLimitDollars] = useState('');
  const [spendMode, setSpendMode] = useState<'hard_stop' | 'alert_only'>('alert_only');
  const [overageEnabled, setOverageEnabled] = useState(true);
  const [targetPlanCode, setTargetPlanCode] = useState('');
  const [preview, setPreview] = useState<{
    estimatedTotalCents?: number;
    currency?: string;
    lineItems?: Array<{ description?: string; amountCents?: number }>;
  } | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const subscriptionQuery = useQuery({
    queryKey: ['billing-subscription', orgId],
    enabled: Boolean(orgId),
    queryFn: async () => (await billingApi.getSubscription(orgId!)) as Subscription,
  });

  const catalogQuery = useQuery({
    queryKey: ['billing-catalog'],
    queryFn: async () => {
      const res = await billingApi.getCatalog();
      const plans =
        res && typeof res === 'object' && Array.isArray((res as { plans?: unknown }).plans)
          ? ((res as { plans: PlanItem[] }).plans)
          : [];
      return plans;
    },
  });

  const usageQuery = useQuery({
    queryKey: ['billing-usage', orgId],
    enabled: Boolean(orgId),
    queryFn: async () => (await billingApi.getUsage(orgId!)) as Usage,
  });

  const invoicesQuery = useQuery({
    queryKey: ['billing-invoices', orgId],
    enabled: Boolean(orgId),
    queryFn: async () => (await billingApi.listInvoices(orgId!)) as Invoice[],
  });

  const plans = catalogQuery.data ?? [];
  const subscription = subscriptionQuery.data;

  const selectedPlan = useMemo(
    () => plans.find((p) => p.code === (targetPlanCode || subscription?.planCode)),
    [plans, targetPlanCode, subscription?.planCode],
  );

  React.useEffect(() => {
    if (subscription?.spendLimit?.monthlySpendCapCents != null) {
      setSpendLimitDollars(String(subscription.spendLimit.monthlySpendCapCents / 100));
    }
    if (subscription?.spendLimit?.mode === 'hard_stop' || subscription?.spendLimit?.mode === 'alert_only') {
      setSpendMode(subscription.spendLimit.mode);
    }
    if (typeof subscription?.spendLimit?.overageEnabled === 'boolean') {
      setOverageEnabled(subscription.spendLimit.overageEnabled);
    }
    if (subscription?.planCode && !targetPlanCode) {
      setTargetPlanCode(subscription.planCode);
    }
  }, [subscription, targetPlanCode]);

  const spendLimitMutation = useMutation({
    mutationFn: async () => {
      if (!orgId) throw new ApiError('Organization is required', 400);
      const amountCents =
        spendLimitDollars.trim() === ''
          ? null
          : Math.round(Number(spendLimitDollars) * 100);
      if (amountCents != null && Number.isNaN(amountCents)) {
        throw new ApiError('Spend limit must be a number', 400);
      }
      return billingApi.setSpendLimit(orgId, {
        amountCents,
        mode: spendMode,
        overageEnabled,
      });
    },
    onSuccess: () => {
      setActionError(null);
      void queryClient.invalidateQueries({ queryKey: ['billing-subscription', orgId] });
    },
    onError: (err: unknown) => {
      setActionError(err instanceof ApiError ? err.userMessage : 'Failed to update spend limit');
    },
  });

  const planChangeMutation = useMutation({
    mutationFn: async () => {
      if (!orgId) throw new ApiError('Organization is required', 400);
      if (!targetPlanCode) throw new ApiError('Select a plan', 400);
      const plan = plans.find((p) => p.code === targetPlanCode);
      return billingApi.changePlan(
        orgId,
        {
          targetPlanCode,
          targetPlanVersion: plan?.version,
          target_plan_code: targetPlanCode,
          target_plan_version: plan?.version,
        },
        crypto.randomUUID(),
      );
    },
    onSuccess: () => {
      setActionError(null);
      void queryClient.invalidateQueries({ queryKey: ['billing-subscription', orgId] });
      void queryClient.invalidateQueries({ queryKey: ['billing-usage', orgId] });
    },
    onError: (err: unknown) => {
      setActionError(err instanceof ApiError ? err.userMessage : 'Failed to change plan');
    },
  });

  const previewMutation = useMutation({
    mutationFn: async () => {
      if (!orgId) throw new ApiError('Organization is required', 400);
      return billingApi.preview(orgId, {
        target_plan_code: targetPlanCode || undefined,
        targetPlanCode: targetPlanCode || undefined,
      });
    },
    onSuccess: (res) => {
      setPreview(res as typeof preview);
      setActionError(null);
    },
    onError: (err: unknown) => {
      setActionError(err instanceof ApiError ? err.userMessage : 'Failed to preview invoice');
    },
  });

  if (tenantLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-fg-muted" />
      </div>
    );
  }

  if (!orgId) {
    return (
      <EmptyState
        icon={<CreditCard className="h-8 w-8" />}
        title="Select an organization"
        description="Billing is organization-scoped."
      />
    );
  }

  const loading =
    subscriptionQuery.isLoading || usageQuery.isLoading || catalogQuery.isLoading;

  return (
    <PageFrame
      title={pageCopy.billing.title}
      description={pageCopy.billing.description}
      breadcrumbs={[
        { label: 'Home', href: '/app' },
        { label: 'Settings', href: '/app/settings' },
        { label: 'Billing' },
      ]}
      actions={
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            void subscriptionQuery.refetch();
            void usageQuery.refetch();
            void invoicesQuery.refetch();
            void catalogQuery.refetch();
          }}
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </Button>
      }
    >
      {actionError ? (
        <p className="mb-4 text-sm text-danger">{actionError}</p>
      ) : null}

      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-fg-muted" />
        </div>
      ) : subscriptionQuery.isError ? (
        <Card>
          <CardContent className="space-y-3 py-10 text-center">
            <p className="text-sm font-medium text-danger">
              {subscriptionQuery.error instanceof ApiError
                ? subscriptionQuery.error.userMessage
                : 'Failed to load subscription'}
            </p>
            <Button variant="outline" size="sm" onClick={() => void subscriptionQuery.refetch()}>
              Try again
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <MetricCard
              label="Current plan"
              value={subscription?.planCode || '—'}
              hint={subscription?.status}
            />
            <MetricCard
              label="Executions used"
              value={formatNumber(usageQuery.data?.executions?.used ?? 0)}
              hint={
                usageQuery.data?.executions?.included != null
                  ? `of ${formatNumber(usageQuery.data.executions.included)} included`
                  : undefined
              }
            />
            <MetricCard
              label="Spend limit"
              value={centsToDollars(subscription?.spendLimit?.monthlySpendCapCents)}
              hint={subscription?.spendLimit?.mode || undefined}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Change plan</CardTitle>
                <CardDescription>Preview and apply a catalog plan for this org.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {catalogQuery.isError ? (
                  <p className="text-sm text-danger">Failed to load catalog</p>
                ) : (
                  <div>
                    <label className="mb-1 block text-xs font-medium text-fg">Plan</label>
                    <Select
                      aria-label="Target plan"
                      value={targetPlanCode}
                      onValueChange={setTargetPlanCode}
                      placeholder="Select plan"
                      options={plans.map((p) => ({
                        value: p.code,
                        label: `${p.displayName || p.code} (v${p.version})`,
                      }))}
                    />
                  </div>
                )}
                {selectedPlan?.description ? (
                  <p className="text-xs text-fg-muted">{selectedPlan.description}</p>
                ) : null}
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={previewMutation.isPending}
                    onClick={() => previewMutation.mutate()}
                  >
                    {previewMutation.isPending ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      'Preview'
                    )}
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={planChangeMutation.isPending || !targetPlanCode}
                    onClick={() => {
                      if (confirm(`Change plan to ${targetPlanCode}?`)) {
                        planChangeMutation.mutate();
                      }
                    }}
                  >
                    {planChangeMutation.isPending ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      'Apply plan change'
                    )}
                  </Button>
                </div>
                {preview ? (
                  <div className="rounded-[var(--jobinn-radius-sm)] border border-border bg-surface-elevated p-3 text-sm">
                    <p className="font-medium text-fg">
                      Estimated total:{' '}
                      {centsToDollars(preview.estimatedTotalCents)}{' '}
                      {preview.currency || 'USD'}
                    </p>
                    {(preview.lineItems ?? []).map((line, i) => (
                      <p key={i} className="text-xs text-fg-muted">
                        {line.description}: {centsToDollars(line.amountCents)}
                      </p>
                    ))}
                  </div>
                ) : null}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Spend limit</CardTitle>
                <CardDescription>Cap monthly spend and overage behavior.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-fg">
                    Monthly cap (USD)
                  </label>
                  <Input
                    type="number"
                    min="0"
                    step="1"
                    value={spendLimitDollars}
                    onChange={(e) => setSpendLimitDollars(e.target.value)}
                    placeholder="Leave empty for no cap"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-fg">Mode</label>
                  <Select
                    aria-label="Spend limit mode"
                    value={spendMode}
                    onValueChange={(v) => setSpendMode(v as 'hard_stop' | 'alert_only')}
                    options={[
                      { value: 'alert_only', label: 'Alert only' },
                      { value: 'hard_stop', label: 'Hard stop' },
                    ]}
                  />
                </div>
                <label className="flex cursor-pointer items-center gap-2 text-sm text-fg">
                  <Checkbox
                    checked={overageEnabled}
                    onChange={(e) => setOverageEnabled(e.target.checked)}
                  />
                  Overage enabled
                </label>
                <Button
                  variant="primary"
                  size="sm"
                  disabled={spendLimitMutation.isPending}
                  onClick={() => spendLimitMutation.mutate()}
                >
                  {spendLimitMutation.isPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    'Save spend limit'
                  )}
                </Button>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Usage</CardTitle>
              <CardDescription>Current billing period consumption.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <p className="mb-1 text-xs font-medium text-fg-muted">Period</p>
                <p className="font-medium text-fg">
                  {(usageQuery.data?.periodStart || '').slice(0, 10) || '—'} →{' '}
                  {(usageQuery.data?.periodEnd || '').slice(0, 10) || '—'}
                </p>
              </div>
              <div>
                <p className="mb-1 text-xs font-medium text-fg-muted">Remaining executions</p>
                <p className="font-medium text-fg">
                  {formatNumber(usageQuery.data?.executions?.remaining ?? 0)}
                </p>
              </div>
              <div>
                <p className="mb-1 text-xs font-medium text-fg-muted">Overage</p>
                <p className="font-medium text-fg">
                  {formatNumber(usageQuery.data?.executions?.overage ?? 0)}
                </p>
              </div>
              <div>
                <p className="mb-1 text-xs font-medium text-fg-muted">Seats</p>
                <p className="font-medium text-fg">
                  {usageQuery.data?.seats?.used ?? 0} / {usageQuery.data?.seats?.included ?? 0}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Invoices</CardTitle>
              <CardDescription>Issued invoices for this organization.</CardDescription>
            </CardHeader>
            <CardContent className="p-0 pt-0">
              {invoicesQuery.isLoading ? (
                <div className="flex h-32 items-center justify-center">
                  <Loader2 className="h-5 w-5 animate-spin text-fg-muted" />
                </div>
              ) : invoicesQuery.isError ? (
                <div className="p-5 text-sm text-danger">
                  {invoicesQuery.error instanceof ApiError
                    ? invoicesQuery.error.userMessage
                    : 'Failed to load invoices'}
                </div>
              ) : (invoicesQuery.data ?? []).length === 0 ? (
                <div className="p-5 text-sm text-fg-muted">No invoices yet.</div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Status</TableHead>
                      <TableHead>Period</TableHead>
                      <TableHead>Total</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead>Link</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(invoicesQuery.data ?? []).map((inv) => (
                      <TableRow key={inv.id}>
                        <TableCell>
                          <Badge variant="default">{inv.status || '—'}</Badge>
                        </TableCell>
                        <TableCell className="text-xs text-fg-secondary">
                          {(inv.periodStart || '').slice(0, 10)} → {(inv.periodEnd || '').slice(0, 10)}
                        </TableCell>
                        <TableCell>{centsToDollars(inv.totalCents)}</TableCell>
                        <TableCell className="text-xs text-fg-muted">
                          {inv.createdAt ? formatRelativeTime(inv.createdAt) : '—'}
                        </TableCell>
                        <TableCell>
                          {inv.hostedInvoiceUrl ? (
                            <a
                              href={inv.hostedInvoiceUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-xs text-fg underline underline-offset-2 hover:text-fg-secondary"
                            >
                              Open
                            </a>
                          ) : (
                            '—'
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </PageFrame>
  );
}
