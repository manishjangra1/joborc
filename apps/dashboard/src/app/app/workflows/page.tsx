import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/page-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { pageCopy } from '@/config/copy';
import { mockWorkflows } from '@/lib/mock-data';
import { formatRelativeTime } from '@/lib/format';
import { EmptyState } from '@/components/ui/empty-state';
import { GitBranch } from 'lucide-react';

export const metadata: Metadata = {
  title: pageCopy.workflows.title,
  description: pageCopy.workflows.description,
};

export default function WorkflowsPage() {
  return (
    <>
      <PageHeader
        title={pageCopy.workflows.title}
        description={pageCopy.workflows.description}
        breadcrumbs={[
          { label: 'Home', href: '/app' },
          { label: 'Workflows' },
        ]}
      />
      {mockWorkflows.length === 0 ? (
        <EmptyState
          icon={<GitBranch className="h-8 w-8" />}
          title="No workflows"
          description="Compose multi-step job graphs when ready."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {mockWorkflows.map((wf) => (
            <Card key={wf.id}>
              <CardHeader className="flex-row items-start justify-between space-y-0">
                <div>
                  <CardTitle>{wf.name}</CardTitle>
                  <p className="mt-1 text-sm text-fg-secondary">
                    {wf.steps} steps · updated {formatRelativeTime(wf.updatedAt)}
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
              <CardContent />
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
