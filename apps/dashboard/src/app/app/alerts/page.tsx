import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/page-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { pageCopy } from '@/config/copy';
import { mockAlerts } from '@/lib/mock-data';
import { formatRelativeTime } from '@/lib/format';
import { EmptyState } from '@/components/ui/empty-state';
import { Bell } from 'lucide-react';

export const metadata: Metadata = {
  title: pageCopy.alerts.title,
  description: pageCopy.alerts.description,
};

export default function AlertsPage() {
  return (
    <>
      <PageHeader
        title={pageCopy.alerts.title}
        description={pageCopy.alerts.description}
        breadcrumbs={[{ label: 'Home', href: '/app' }, { label: 'Alerts' }]}
      />
      {mockAlerts.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-8 w-8" />}
          title="No alerts"
          description="Alert rules will surface queue and worker incidents here."
        />
      ) : (
        <div className="space-y-3">
          {mockAlerts.map((a) => (
            <Card key={a.id}>
              <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-base">{a.title}</CardTitle>
                <Badge
                  variant={
                    a.severity === 'danger'
                      ? 'danger'
                      : a.severity === 'warning'
                        ? 'warning'
                        : 'info'
                  }
                >
                  {a.severity}
                </Badge>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-fg-secondary">{a.message}</p>
                <p className="mt-2 text-xs text-fg-muted">
                  {formatRelativeTime(a.createdAt)}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
