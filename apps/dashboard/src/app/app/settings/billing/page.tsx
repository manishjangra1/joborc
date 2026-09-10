'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { PageHeader } from '@/components/ui/page-header';
import { MetricCard } from '@/components/ui/metric-card';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { pageCopy } from '@/config/copy';
import { billingApi } from '@/lib/api';
import { useTenant } from '@/components/providers/tenant-provider';
import { Loader2 } from 'lucide-react';

export default function BillingPage() {
  const { activeOrg } = useTenant();
  const [subscription, setSubscription] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchBilling = useCallback(async () => {
    if (!activeOrg?.id) return;
    try {
      setIsLoading(true);
      const res = await billingApi.getSubscription(activeOrg.id).catch(() => null);
      setSubscription(res);
    } catch {
      // ignore
    } finally {
      setIsLoading(false);
    }
  }, [activeOrg?.id]);

  useEffect(() => {
    fetchBilling();
  }, [fetchBilling]);

  const planName = subscription?.tier || subscription?.planName || 'Developer';
  const status = subscription?.status || 'active';
  const quota = subscription?.jobQuota || subscription?.quota || '1,000,000';

  return (
    <>
      <PageHeader
        title={pageCopy.billing.title}
        description={pageCopy.billing.description}
        breadcrumbs={[
          { label: 'Home', href: '/app' },
          { label: 'Settings', href: '/app/settings' },
          { label: 'Billing' },
        ]}
        actions={
          <Button variant="accent" size="sm">
            Upgrade Plan
          </Button>
        }
      />
      {isLoading ? (
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-fg-muted" />
        </div>
      ) : (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-3">
            <MetricCard label="Current Plan" value={planName} hint={status} />
            <MetricCard label="Monthly Quota" value={quota} />
            <MetricCard label="Organization" value={activeOrg?.name || 'Active'} />
          </div>
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle>Plan Details & Invoicing</CardTitle>
              <Badge variant="brand">{planName}</Badge>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-fg-secondary">
              <p>Active plan with automated scale-out, retention policies, and team permissions.</p>
              <p className="text-fg-muted text-xs">
                Managed via Stripe Billing integration for {activeOrg?.name}.
              </p>
            </CardContent>
          </Card>
        </>
      )}
    </>
  );
}
