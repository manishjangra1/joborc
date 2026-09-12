'use client';

import React from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { formatNumber, formatDate } from '@/lib/format';
import { AlertTriangle, Clock, Layers, ShieldAlert } from 'lucide-react';
import type { AccountUsageSummary, QuotaMetric } from './types';

interface UsageQuotasProps {
  usageSummary: AccountUsageSummary;
}

type QuotaSeverity = 'normal' | 'approaching' | 'near_limit' | 'exceeded';

function getQuotaStatus(used: number, included: number, unlimited?: boolean): {
  percent: number;
  severity: QuotaSeverity;
  label: string;
} {
  if (unlimited || included <= 0) {
    return { percent: 0, severity: 'normal', label: 'Unlimited' };
  }

  const percent = Math.min(100, Math.round((used / included) * 100));
  const rawRatio = used / included;

  if (rawRatio >= 1.0) {
    return { percent: 100, severity: 'exceeded', label: 'Quota reached' };
  }
  if (rawRatio >= 0.9) {
    return { percent, severity: 'near_limit', label: `${percent}% used` };
  }
  if (rawRatio >= 0.75) {
    return { percent, severity: 'approaching', label: `${percent}% used` };
  }
  return { percent, severity: 'normal', label: `${percent}% used` };
}

function getProgressBarClasses(severity: QuotaSeverity) {
  switch (severity) {
    case 'exceeded':
      return 'bg-danger';
    case 'near_limit':
      return 'bg-warning';
    case 'approaching':
      return 'bg-warning/80';
    case 'normal':
    default:
      return 'bg-brand';
  }
}

function getStatusBadgeClasses(severity: QuotaSeverity) {
  switch (severity) {
    case 'exceeded':
      return 'text-danger bg-danger/10 border-danger/20';
    case 'near_limit':
      return 'text-warning bg-warning/10 border-warning/20';
    case 'approaching':
      return 'text-warning bg-warning/10 border-warning/20';
    case 'normal':
    default:
      return 'text-fg-secondary bg-surface-elevated border-border';
  }
}

export function UsageQuotas({ usageSummary }: UsageQuotasProps) {
  const periodLabel =
    usageSummary.periodStart && usageSummary.periodEnd
      ? `${formatDate(usageSummary.periodStart)} → ${formatDate(usageSummary.periodEnd)}`
      : 'Current billing period';

  return (
    <Card className="border-border bg-surface">
      <CardHeader className="flex flex-col gap-1 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="text-base font-semibold text-fg">Usage & Quotas</CardTitle>
          <CardDescription className="text-xs text-fg-muted">
            Aggregated consumption across all organizations and projects in your billing account.
          </CardDescription>
        </div>
        <div className="flex items-center gap-2 text-xs text-fg-muted">
          <Clock className="h-3.5 w-3.5" />
          <span>{periodLabel}</span>
          {usageSummary.daysRemaining != null ? (
            <span className="rounded bg-surface-elevated px-1.5 py-0.5 font-medium text-fg">
              {usageSummary.daysRemaining}d left
            </span>
          ) : null}
        </div>
      </CardHeader>

      <CardContent className="p-4 sm:p-5">
        {/* Execution Highlight Row */}
        <div className="mb-5 rounded-[var(--jobinn-radius-sm)] border border-border bg-surface-elevated p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-fg">Job Executions</span>
                {usageSummary.executions.overage > 0 ? (
                  <span className="flex items-center gap-1 rounded border border-warning/20 bg-warning/10 px-1.5 py-0.5 text-[10px] font-medium text-warning">
                    <AlertTriangle className="h-3 w-3" />
                    {formatNumber(usageSummary.executions.overage)} overage executions
                  </span>
                ) : null}
              </div>
              <p className="text-[11px] text-fg-muted">
                Metered units billed per run attempt. Resets at cycle close.
              </p>
            </div>

            <div className="flex items-baseline gap-2 font-mono">
              <span className="text-xl font-bold text-fg">
                {formatNumber(usageSummary.executions.used)}
              </span>
              <span className="text-xs text-fg-muted">
                / {usageSummary.executions.included === -1 ? 'Unlimited' : formatNumber(usageSummary.executions.included)}
              </span>
            </div>
          </div>

          {/* Execution Progress Bar */}
          {usageSummary.executions.included !== -1 ? (
            <div className="mt-3 space-y-1.5">
              {(() => {
                const status = getQuotaStatus(
                  usageSummary.executions.used,
                  usageSummary.executions.included
                );
                return (
                  <>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-surface">
                      <div
                        className={`h-full transition-all duration-300 ${getProgressBarClasses(
                          status.severity
                        )}`}
                        style={{ width: `${status.percent}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-fg-muted">
                      <span>{status.percent}% consumed</span>
                      <span>
                        {formatNumber(usageSummary.executions.remaining)} remaining
                      </span>
                    </div>
                  </>
                );
              })()}
            </div>
          ) : null}
        </div>

        {/* Quota Grid */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {usageSummary.quotas
            .filter((q) => q.dimension !== 'executions')
            .map((quota) => {
              const status = getQuotaStatus(quota.used, quota.included, quota.unlimited);
              return (
                <div
                  key={quota.dimension}
                  className="flex flex-col justify-between rounded-[var(--jobinn-radius-sm)] border border-border bg-surface-elevated p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-medium text-fg">{quota.label}</span>
                    <span
                      className={`rounded border px-1.5 py-0.5 text-[10px] font-mono font-medium ${getStatusBadgeClasses(
                        status.severity
                      )}`}
                    >
                      {quota.unlimited ? 'Unlimited' : status.label}
                    </span>
                  </div>

                  <div className="mt-3 space-y-2">
                    <div className="flex items-baseline justify-between">
                      <span className="font-mono text-sm font-semibold text-fg">
                        {formatNumber(quota.used)}
                      </span>
                      <span className="text-xs text-fg-muted">
                        limit: {quota.unlimited ? '∞' : formatNumber(quota.included)}
                      </span>
                    </div>

                    {!quota.unlimited && quota.included > 0 ? (
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface">
                        <div
                          className={`h-full transition-all duration-300 ${getProgressBarClasses(
                            status.severity
                          )}`}
                          style={{ width: `${status.percent}%` }}
                        />
                      </div>
                    ) : null}
                  </div>
                </div>
              );
            })}
        </div>
      </CardContent>
    </Card>
  );
}
