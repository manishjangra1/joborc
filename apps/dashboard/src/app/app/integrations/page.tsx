import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { pageCopy } from '@/config/copy';
import { mockIntegrations } from '@/lib/mock-data';

export const metadata: Metadata = {
  title: pageCopy.integrations.title,
  description: pageCopy.integrations.description,
};

export default function IntegrationsPage() {
  return (
    <>
      <PageHeader
        title={pageCopy.integrations.title}
        description={pageCopy.integrations.description}
        breadcrumbs={[
          { label: 'Home', href: '/app' },
          { label: 'Integrations' },
        ]}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        {mockIntegrations.map((item) => (
          <Card key={item.id}>
            <CardHeader className="flex-row items-start justify-between space-y-0">
              <div>
                <CardTitle>{item.name}</CardTitle>
                <CardDescription className="mt-1">
                  {item.category} · {item.description}
                </CardDescription>
              </div>
              <Badge variant={item.connected ? 'success' : 'muted'}>
                {item.connected ? 'connected' : 'available'}
              </Badge>
            </CardHeader>
            <CardContent>
              <Button variant={item.connected ? 'secondary' : 'accent'} size="sm">
                {item.connected ? 'Manage' : 'Connect'}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </>
  );
}
