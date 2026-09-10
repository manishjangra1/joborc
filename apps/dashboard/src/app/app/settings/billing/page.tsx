import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/page-header';
import { MetricCard } from '@/components/ui/metric-card';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { pageCopy } from '@/config/copy';

export const metadata: Metadata = {
  title: pageCopy.billing.title,
  description: pageCopy.billing.description,
};

export default function BillingPage() {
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
            Upgrade plan
          </Button>
        }
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <MetricCard label="Plan" value="Pro" hint="Billed monthly" />
        <MetricCard label="Jobs this month" value="1.2M" />
        <MetricCard label="Seats" value="5" />
      </div>
      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle>Current plan</CardTitle>
          <Badge variant="brand">Pro</Badge>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-fg-secondary">
          <p>Includes 2M jobs / month, audit log, and priority support.</p>
          <p className="text-fg-muted">Next invoice on the 1st · mock data</p>
        </CardContent>
      </Card>
    </>
  );
}
