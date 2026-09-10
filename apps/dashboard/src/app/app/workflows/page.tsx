'use client';

import React from 'react';
import { PageHeader } from '@/components/ui/page-header';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { pageCopy } from '@/config/copy';
import { EmptyState } from '@/components/ui/empty-state';
import { GitBranch, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Workflow } from '@/types/models';

export default function WorkflowsPage() {
  const workflows: Workflow[] = [
    {
      id: 'wf_ingest_pipeline',
      name: 'Batch Telemetry Ingestion & Aggregation',
      status: 'active',
      steps: 4,
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'wf_notification_broadcast',
      name: 'Multi-Channel Alert Dispatcher',
      status: 'active',
      steps: 3,
      updatedAt: new Date().toISOString(),
    },
  ];

  return (
    <>
      <PageHeader
        title={pageCopy.workflows.title}
        description={pageCopy.workflows.description}
        breadcrumbs={[
          { label: 'Home', href: '/app' },
          { label: 'Workflows' },
        ]}
        actions={
          <Button variant="accent" size="sm" className="flex items-center gap-1.5">
            <Plus className="h-3.5 w-3.5" />
            <span>Create Workflow</span>
          </Button>
        }
      />
      {workflows.length === 0 ? (
        <EmptyState
          icon={<GitBranch className="h-8 w-8" />}
          title="No workflows"
          description="Compose multi-step job graphs and orchestrated pipelines."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {workflows.map((wf) => (
            <Card key={wf.id}>
              <CardHeader className="flex-row items-start justify-between space-y-0">
                <div>
                  <CardTitle>{wf.name}</CardTitle>
                  <p className="mt-1 text-sm text-fg-secondary">
                    {wf.steps} pipeline steps · Orchestrated execution
                  </p>
                </div>
                <Badge
                  variant={
                    wf.status === 'active'
                      ? 'success'
                      : wf.status === 'paused'
                        ? 'warning'
                        : 'muted'
                  }
                >
                  {wf.status}
                </Badge>
              </CardHeader>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
