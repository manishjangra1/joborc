'use client';

import * as React from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { formatNumber, formatDate } from '@/lib/format';
import { AlertTriangle, Clock } from 'lucide-react';
import { billingCopy } from '@/config/observe-manage';
import { cn } from '@/lib/utils';
import type { AccountUsageSummary } from './types';

interface UsageQuotasProps {
  usageSummary: AccountUsageSummary;
}

export function UsageQuotas({ usageSummary }: UsageQuotasProps) {
  const periodLabel =
    usageSummary.periodStart && usageSummary.periodEnd
      ? `${formatDate(usageSummary.periodStart)} → ${formatDate(usageSummary.periodEnd)}`
      : 'Current billing period';

  const execUsed = usageSummary.executions.used;
  const execIncluded = usageSummary.executions.included;
  const execPercent =
    execIncluded > 0 ? Math.min(100, Math.round((execUsed / execIncluded) * 100)) : 0;

  return (
    <Card className="border-border bg-surface">
      <CardHeader className="flex flex-col gap-1 border-b border-border pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="text-sm font-semibold tracking-tight text-fg sm:text-base">
            {billingCopy.quotas.title}
          </CardTitle>
          <CardDescription className="text-xs text-fg-muted mt-0.5">
            {billingCopy.quotas.description}
          </CardDescription>
        </div>
        <div className="flex items-center gap-2 text-xs font-mono text-fg-muted">
          <Clock className="h-3.5 w-3.5" />
          <span>{periodLabel}</span>
          {usageSummary.daysRemaining != null ? (
            <span className="rounded bg-surface-elevated px-1.5 py-0.5 font-medium text-fg border border-border">
              {usageSummary.daysRemaining}d left
            </span>
          ) : null}
        </div>
      </CardHeader>

      <CardContent className="p-3.5 sm:p-4 space-y-3.5">
        {/* Execution Meter Banner */}
        <div className="rounded-[var(--joborc-radius-sm)] border border-border bg-surface-elevated p-3 sm:p-3.5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-fg">
                  {billingCopy.quotas.jobExecutions}
                </span>
                {usageSummary.executions.overage > 0 ? (
                  <span className="flex items-center gap-1 rounded border border-warning/20 bg-warning/10 px-1.5 py-0.5 text-[10px] font-medium font-mono text-warning">
                    <AlertTriangle className="h-3 w-3" />
                    {formatNumber(usageSummary.executions.overage)} {billingCopy.quotas.overageExecutions}
                  </span>
                ) : null}
              </div>
              <p className="text-[11px] text-fg-muted">
                {billingCopy.quotas.executionsSub}
              </p>
            </div>

            <div className="flex items-baseline gap-1.5 font-mono">
              <span className="text-lg font-bold text-fg">
                {formatNumber(execUsed)}
              </span>
              <span className="text-xs text-fg-muted">
                / {execIncluded === -1 ? billingCopy.quotas.unlimited : formatNumber(execIncluded)}
              </span>
            </div>
          </div>

          {/* Progress Bar */}
          {execIncluded !== -1 ? (
            <div className="mt-2.5 space-y-1">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface">
                <div
                  className="h-full bg-brand transition-all duration-300"
                  style={{ width: `${Math.max(execPercent > 0 ? 3 : 0, execPercent)}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] font-mono text-fg-muted">
                <span>{execPercent}% {billingCopy.quotas.consumed}</span>
                <span>
                  {formatNumber(usageSummary.executions.remaining)} {billingCopy.quotas.remaining}
                </span>
              </div>
            </div>
          ) : null}
        </div>

        {/* Quota Grid */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
          {usageSummary.quotas
            .filter((q) => q.dimension !== 'executions')
            .map((quota) => {
              const used = quota.used;
              const included = quota.included;
              const unlimited = quota.unlimited || included <= 0;
              const ratio = unlimited ? 0 : Math.min(100, Math.round((used / included) * 100));

              return (
                <div
                  key={quota.dimension}
                  className="flex flex-col justify-between rounded-[var(--joborc-radius-sm)] border border-border bg-surface-elevated p-2.5 sm:p-3"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-medium text-fg-muted truncate">
                      {quota.label}
                    </span>
                    <span className="text-[10px] font-mono text-fg-muted">
                      {unlimited ? '∞' : `${ratio}%`}
                    </span>
                  </div>

                  <div className="mt-2 space-y-1.5">
                    <div className="flex items-baseline justify-between font-mono">
                      <span className="text-sm font-semibold text-fg">
                        {formatNumber(used)}
                      </span>
                      <span className="text-[11px] text-fg-muted">
                        / {unlimited ? '∞' : formatNumber(included)}
                      </span>
                    </div>

                    {!unlimited ? (
                      <div className="h-1 w-full overflow-hidden rounded-full bg-surface">
                        <div
                          className={cn(
                            'h-full transition-all duration-300',
                            ratio > 100 ? 'bg-danger' : ratio >= 90 ? 'bg-warning' : 'bg-brand'
                          )}
                          style={{ width: `${Math.max(ratio > 0 ? 4 : 0, Math.min(100, ratio))}%` }}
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
