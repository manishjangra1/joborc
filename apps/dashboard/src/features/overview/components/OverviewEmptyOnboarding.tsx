import React from 'react';
import { EmptyState, CodeBlock, Button } from '@jobinn/ui';

export interface OverviewEmptyOnboardingProps {
  onNavigate?: (path: string) => void;
  className?: string;
}

const SNIPPET = `import { JobinnClient } from '@jobinn/sdk';

const client = new JobinnClient({
  apiKey: process.env.JOBINN_API_KEY,
});

// PC-01 North-star enqueue
const job = await client.jobs.enqueue({
  queue: 'default',
  type: 'email.send',
  payload: { to: 'user@example.com', template: 'welcome' },
});

console.log('Enqueued job ID:', job.id);`;

export const OverviewEmptyOnboarding: React.FC<OverviewEmptyOnboardingProps> = ({
  onNavigate = (path) => {
    if (typeof window !== 'undefined') window.location.href = path;
  },
  className,
}) => {
  return (
    <div
      className={className}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--jobinn-space-6, 24px)',
        maxWidth: '800px',
        margin: '0 auto',
        padding: 'var(--jobinn-space-6, 24px) 0',
      }}
    >
      <EmptyState
        icon="play"
        title="No jobs observed yet"
        description="Enqueue your first background job using the Jobinn Node SDK to begin observing executions in realtime."
        action={
          <Button
            variant="primary"
            size="sm"
            onClick={() => onNavigate('/settings/api-keys')}
          >
            Create API Key
          </Button>
        }
      />

      <div
        style={{
          backgroundColor: 'var(--jobinn-color-bg-subtle)',
          borderRadius: 'var(--jobinn-radius-md, 8px)',
          border: '1px solid var(--jobinn-color-border)',
          padding: 'var(--jobinn-space-4, 16px)',
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--jobinn-space-3, 12px)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '0.875rem', fontWeight: 600 }}>
            Quickstart (PC-01 SDK Enqueue)
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onNavigate('/settings/api-keys')}
          >
            Get Credentials
          </Button>
        </div>
        <CodeBlock code={SNIPPET} language="typescript" />
      </div>
    </div>
  );
};
