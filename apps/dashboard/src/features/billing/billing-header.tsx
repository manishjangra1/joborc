'use client';

import * as React from 'react';
import { Button } from '@/components/ui/button';
import { ShieldCheck, RefreshCw, Sliders, ExternalLink } from 'lucide-react';
import { billingCopy } from '@/config/observe-manage';
import { operateCopy } from '@/config/operate';
import { cn } from '@/lib/utils';
import type { BillingAccountDetails } from './types';

interface BillingHeaderProps {
  account: BillingAccountDetails;
  isRefreshing: boolean;
  onRefresh: () => void;
  onOpenSpendLimit: () => void;
  onManageBilling?: () => void;
  manageBillingPending?: boolean;
}

export function BillingHeader({
  account,
  isRefreshing,
  onRefresh,
  onOpenSpendLimit,
  onManageBilling,
  manageBillingPending,
}: BillingHeaderProps) {
  return (
    <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-border/80 pb-3">
      <div>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-xl font-semibold tracking-tight text-fg">
            {billingCopy.page.title}
          </h1>
          <span className="inline-flex items-center gap-1.5 rounded-[var(--joborc-radius-sm)] border border-border bg-surface-elevated px-2 py-0.5 text-xs text-fg-secondary font-mono">
            <ShieldCheck className="h-3.5 w-3.5 text-fg-muted" />
            <span className="font-medium text-fg">{account.name}</span>
            <span className="text-fg-muted">·</span>
            <span>
              {account.totalOrganizations} {account.totalOrganizations === 1 ? 'org' : 'orgs'}
            </span>
            <span className="text-fg-muted">·</span>
            <span>
              {account.totalProjects} {account.totalProjects === 1 ? 'project' : 'projects'}
            </span>
          </span>
        </div>
        <p className="text-xs text-fg-muted mt-0.5">
          {billingCopy.page.description}
        </p>
      </div>

      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={onRefresh}
          disabled={isRefreshing}
          className="h-8 gap-1.5 px-2.5 text-xs font-mono"
        >
          <RefreshCw
            className={cn(
              'h-3 w-3',
              isRefreshing ? 'animate-spin text-brand' : 'text-fg-muted'
            )}
          />
          <span>{isRefreshing ? billingCopy.actions.syncing : operateCopy.common.refresh}</span>
        </Button>

        {onManageBilling ? (
          <Button
            variant="outline"
            size="sm"
            onClick={onManageBilling}
            disabled={manageBillingPending}
            className="h-8 gap-1.5 px-3 text-xs"
          >
            <ExternalLink className="h-3.5 w-3.5 text-fg-muted" />
            <span>{billingCopy.actions.manageBilling}</span>
          </Button>
        ) : null}

        <Button
          variant="outline"
          size="sm"
          onClick={onOpenSpendLimit}
          className="h-8 gap-1.5 px-3 text-xs"
        >
          <Sliders className="h-3.5 w-3.5 text-fg-muted" />
          <span>{billingCopy.actions.spendLimit}</span>
        </Button>
      </div>
    </header>
  );
}
