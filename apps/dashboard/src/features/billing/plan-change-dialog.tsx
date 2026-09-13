'use client';

import * as React from 'react';
import { useState, useEffect } from 'react';
import { Dialog } from '@joborc/ui';
import { Button } from '@/components/ui/button';
import { AlertCircle, Check, Loader2, ShieldAlert, Sparkles } from 'lucide-react';
import { formatNumber } from '@/lib/format';
import { billingCopy } from '@/config/observe-manage';
import type { PlanCatalogItem } from './types';

interface PlanChangeDialogProps {
  open: boolean;
  onClose: () => void;
  targetPlan?: PlanCatalogItem;
  currentPlan?: PlanCatalogItem;
  currentProjectsCount: number;
  /** Paid upgrades open Paddle checkout; free downgrades use plan-change. */
  onConfirm: (targetPlanCode: string) => Promise<void>;
  previewFetcher: (targetPlanCode: string) => Promise<{
    estimatedTotalCents?: number;
    currency?: string;
    lineItems?: Array<{ description?: string; amountCents?: number }>;
  }>;
}

function centsToDollars(cents?: number | null) {
  if (cents == null || Number.isNaN(cents)) return '—';
  return `$${(cents / 100).toFixed(2)}`;
}

function isPaidPlan(plan?: PlanCatalogItem): boolean {
  if (!plan) return false;
  if (plan.code.toLowerCase() === 'free') return false;
  return (plan.prices?.[0]?.amountCents ?? 0) > 0 || plan.code.toLowerCase() !== 'free';
}

export function PlanChangeDialog({
  open,
  onClose,
  targetPlan,
  currentPlan,
  currentProjectsCount,
  onConfirm,
  previewFetcher,
}: PlanChangeDialogProps) {
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<{
    estimatedTotalCents?: number;
    currency?: string;
    lineItems?: Array<{ description?: string; amountCents?: number }>;
  } | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  useEffect(() => {
    if (!open || !targetPlan) {
      setError(null);
      setPreview(null);
      return;
    }

    let isMounted = true;
    setPreviewLoading(true);
    setError(null);

    previewFetcher(targetPlan.code)
      .then((res) => {
        if (isMounted) {
          setPreview(res);
          setPreviewLoading(false);
        }
      })
      .catch(() => {
        if (isMounted) {
          setPreviewLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [open, targetPlan, previewFetcher]);

  if (!targetPlan) return null;

  const requiresCheckout = isPaidPlan(targetPlan);
  const isUpgrade =
    (targetPlan.prices?.[0]?.amountCents ?? 0) >= (currentPlan?.prices?.[0]?.amountCents ?? 0);
  const targetProjectLimit =
    targetPlan.includedQuotas.find((q) => q.dimension === 'projects')?.quantity ?? 1;
  const exceedsProjectLimit =
    targetProjectLimit !== -1 && currentProjectsCount > targetProjectLimit;

  const targetExecutions =
    targetPlan.includedQuotas.find((q) => q.dimension === 'executions')?.quantity ?? 25000;
  const currentExecutions =
    currentPlan?.includedQuotas.find((q) => q.dimension === 'executions')?.quantity ?? 25000;

  const targetPrice = targetPlan.prices?.[0];
  const targetPriceDisplay =
    targetPrice?.amountCents === 0
      ? '$0 / month'
      : targetPrice?.amountCents != null
        ? `$${(targetPrice.amountCents / 100).toFixed(0)} / ${targetPrice.interval || 'month'}`
        : 'Custom';

  const handleConfirm = async () => {
    setError(null);
    setIsPending(true);
    try {
      await onConfirm(targetPlan.code);
      onClose();
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : requiresCheckout
            ? 'Failed to start checkout'
            : 'Failed to change subscription plan';
      setError(msg);
    } finally {
      setIsPending(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={() => {
        if (!isPending) onClose();
      }}
      title={
        <div className="flex items-center gap-2">
          {isUpgrade ? (
            <Sparkles className="h-4 w-4 text-brand" />
          ) : (
            <ShieldAlert className="h-4 w-4 text-warning" />
          )}
          <span>
            {isUpgrade
              ? `${billingCopy.dialog.upgradeTitle} ${targetPlan.displayName}`
              : `${billingCopy.dialog.downgradeTitle} ${targetPlan.displayName}`}
          </span>
        </div>
      }
      footer={
        <div className="flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            disabled={isPending}
            className="h-8 text-xs font-mono"
          >
            {billingCopy.dialog.cancel}
          </Button>
          <Button
            type="button"
            variant={isUpgrade ? 'primary' : 'outline'}
            size="sm"
            onClick={handleConfirm}
            disabled={isPending || exceedsProjectLimit}
            className="h-8 text-xs font-medium"
          >
            {isPending ? (
              <>
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                {requiresCheckout ? billingCopy.dialog.openingCheckout : billingCopy.dialog.applying}
              </>
            ) : requiresCheckout ? (
              billingCopy.dialog.continueCheckout
            ) : isUpgrade ? (
              billingCopy.dialog.confirmUpgrade
            ) : (
              billingCopy.dialog.confirmDowngrade
            )}
          </Button>
        </div>
      }
    >
      <div className="space-y-4 text-xs">
        {error ? (
          <div className="flex items-center gap-2 rounded-[var(--joborc-radius-sm)] border border-danger/20 bg-danger/10 p-2.5 text-danger font-mono text-[11px]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}

        {exceedsProjectLimit ? (
          <div className="flex items-start gap-2.5 rounded-[var(--joborc-radius-sm)] border border-danger/30 bg-danger/10 p-3 text-danger">
            <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Resource limit exceeded for {targetPlan.displayName}</p>
              <p className="mt-1 text-[11px] leading-relaxed text-fg-secondary">
                Your account currently has <strong>{currentProjectsCount} projects</strong>, but the{' '}
                {targetPlan.displayName} plan allows a maximum of <strong>{targetProjectLimit}</strong>.
                Please delete or archive excess projects before downgrading.
              </p>
            </div>
          </div>
        ) : null}

        <div className="rounded-[var(--joborc-radius-sm)] border border-border bg-surface-elevated p-3.5 space-y-2.5">
          <div className="flex items-center justify-between border-b border-border pb-2">
            <span className="font-medium text-fg">New Plan Price</span>
            <span className="font-mono text-sm font-bold text-fg">{targetPriceDisplay}</span>
          </div>

          <div className="space-y-1.5 pt-1">
            <div className="flex items-center gap-2 text-fg">
              <Check className="h-3.5 w-3.5 text-brand shrink-0" />
              <span>
                <strong className="font-mono">
                  {targetExecutions === -1
                    ? billingCopy.quotas.unlimited
                    : formatNumber(targetExecutions)}
                </strong>{' '}
                executions / month
                {targetExecutions > currentExecutions ? (
                  <span className="ml-1 text-[10px] text-brand font-mono font-medium">
                    (+{formatNumber(targetExecutions - currentExecutions)})
                  </span>
                ) : null}
              </span>
            </div>

            <div className="flex items-center gap-2 text-fg">
              <Check className="h-3.5 w-3.5 text-brand shrink-0" />
              <span>
                <strong className="font-mono">
                  {targetProjectLimit === -1 ? billingCopy.quotas.unlimited : targetProjectLimit}
                </strong>{' '}
                {targetProjectLimit === 1 ? 'project' : 'projects'}
              </span>
            </div>

            {targetPlan.features?.workflows ? (
              <div className="flex items-center gap-2 text-fg">
                <Check className="h-3.5 w-3.5 text-brand shrink-0" />
                <span>Workflows engine included</span>
              </div>
            ) : null}
          </div>
        </div>

        {previewLoading ? (
          <div className="flex items-center justify-center p-3 text-fg-muted font-mono text-[11px]">
            <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin text-brand" />
            Calculating invoice estimate…
          </div>
        ) : preview ? (
          <div className="rounded-[var(--joborc-radius-sm)] border border-border bg-surface-elevated p-3 space-y-1.5">
            <div className="flex items-center justify-between font-medium text-fg">
              <span>Estimated due now:</span>
              <span className="font-mono text-sm font-semibold">
                {centsToDollars(preview.estimatedTotalCents)} {preview.currency || 'USD'}
              </span>
            </div>
            {(preview.lineItems ?? []).map((item, idx) => (
              <div key={idx} className="flex justify-between text-[11px] text-fg-muted">
                <span>{item.description}</span>
                <span className="font-mono">{centsToDollars(item.amountCents)}</span>
              </div>
            ))}
          </div>
        ) : null}

        <p className="text-[11px] text-fg-muted leading-relaxed">
          {requiresCheckout
            ? 'You will complete payment securely in Paddle checkout. Your plan activates after payment succeeds.'
            : 'Subscription changes apply immediately. Overage and metered charges are calculated and finalized at the end of the billing cycle.'}
        </p>
      </div>
    </Dialog>
  );
}
