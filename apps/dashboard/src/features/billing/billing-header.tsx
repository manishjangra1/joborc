'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { RefreshCw, Sliders, ShieldCheck } from 'lucide-react';
import type { BillingAccountDetails } from './types';

interface BillingHeaderProps {
  account: BillingAccountDetails;
  isRefreshing: boolean;
  onRefresh: () => void;
  onOpenSpendLimit: () => void;
}

export function BillingHeader({
  account,
  isRefreshing,
  onRefresh,
  onOpenSpendLimit,
}: BillingHeaderProps) {
  return (
    <div className="flex flex-col gap-4 border-b border-border pb-5 pt-1 lg:flex-row lg:items-end lg:justify-between">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-xl font-semibold tracking-tight text-fg">Billing</h1>
          <div className="flex items-center gap-1.5 rounded-[var(--jobinn-radius-sm)] border border-border bg-surface px-2.5 py-0.5 text-xs text-fg-secondary">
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
          </div>
        </div>
        <p className="text-xs text-fg-secondary">
          Plans, usage, quotas, and invoices for your billing account.
        </p>
      </div>

      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={onOpenSpendLimit}
          className="h-8 text-xs font-medium"
        >
          <Sliders className="mr-1.5 h-3.5 w-3.5 text-fg-muted" />
          Spend limit
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={onRefresh}
          disabled={isRefreshing}
          className="h-8 text-xs font-medium"
        >
          <RefreshCw
            className={`mr-1.5 h-3.5 w-3.5 text-fg-muted ${
              isRefreshing ? 'animate-spin' : ''
            }`}
          />
          Refresh
        </Button>
      </div>
    </div>
  );
}
