'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/ui/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { pageCopy } from '@/config/copy';
import type { Integration } from '@/types/models';

export default function IntegrationsPage() {
  const [integrations, setIntegrations] = useState<Integration[]>([
    {
      id: 'int_slack',
      name: 'Slack Webhooks',
      category: 'Alerting & Notifications',
      connected: true,
      description: 'Stream dead-letter and cluster warning alerts to Slack channels.',
    },
    {
      id: 'int_datadog',
      name: 'Datadog / OpenTelemetry',
      category: 'APM & Telemetry',
      connected: false,
      description: 'Export queue depths, worker utilization, and latency percentiles.',
    },
    {
      id: 'int_aws_s3',
      name: 'AWS S3 & MinIO Storage',
      category: 'Artifacts & Large Payloads',
      connected: true,
      description: 'Offload large job payload artifacts directly to object storage.',
    },
    {
      id: 'int_stripe',
      name: 'Stripe Billing',
      category: 'Payments',
      connected: true,
      description: 'Automated metered invoicing and seat management.',
    },
  ]);

  const toggleConnection = (id: string) => {
    setIntegrations((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, connected: !item.connected } : item
      )
    );
  };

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
        {integrations.map((item) => (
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
              <Button
                variant={item.connected ? 'secondary' : 'accent'}
                size="sm"
                onClick={() => toggleConnection(item.id)}
              >
                {item.connected ? 'Manage' : 'Connect'}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </>
  );
}
