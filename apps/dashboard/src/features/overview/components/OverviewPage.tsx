import React from 'react';
import { PageHeader, Skeleton } from '@jobinn/ui';
import type { OverviewVM } from '../view-models/overviewVM.js';
import { OverviewHealthStrip } from './OverviewHealthStrip.js';
import { OverviewQuickActions } from './OverviewQuickActions.js';
import { OverviewRecentJobs } from './OverviewRecentJobs.js';
import { OverviewEmptyOnboarding } from './OverviewEmptyOnboarding.js';

export interface OverviewPageProps {
  data: OverviewVM;
  onNavigate?: (path: string) => void;
  onOpenJob?: (jobId: string) => void;
}

export const OverviewPage: React.FC<OverviewPageProps> = ({
  data,
  onNavigate,
  onOpenJob,
}) => {
  if (data.isLoading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--jobinn-space-4, 16px)' }}>
        <Skeleton width="200px" height="32px" />
        <Skeleton width="100%" height="80px" />
        <Skeleton width="100%" height="300px" />
      </div>
    );
  }

  const hasJobs = data.recentJobs.length > 0;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--jobinn-space-6, 24px)',
        maxWidth: '1200px',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 'var(--jobinn-space-4, 16px)' }}>
        <PageHeader
          title="Overview"
          description="System health and recent job execution stream."
        />
        <OverviewQuickActions onNavigate={onNavigate} />
      </div>

      <OverviewHealthStrip health={data.health} />

      {hasJobs ? (
        <OverviewRecentJobs jobs={data.recentJobs} onOpenJob={onOpenJob} />
      ) : (
        <OverviewEmptyOnboarding onNavigate={onNavigate} />
      )}
    </div>
  );
};
