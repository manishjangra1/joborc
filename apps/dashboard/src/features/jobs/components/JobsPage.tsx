import React, { useState } from 'react';
import { PageHeader, Skeleton, Pagination } from '@jobinn/ui';
import type { JobsListVM, JobsFilterState } from '../view-models/jobsVM.js';
import { JobsFilterBar } from './JobsFilterBar.js';
import { JobsBulkActions } from './JobsBulkActions.js';
import { JobsTable } from './JobsTable.js';

export interface JobsPageProps {
  data: JobsListVM;
  filters: JobsFilterState;
  onFilterChange: (filters: JobsFilterState) => void;
  hasNext?: boolean;
  hasPrev?: boolean;
  onNext?: () => void;
  onPrev?: () => void;
  onOpenJob?: (jobId: string) => void;
  onRetryJob?: (jobId: string) => void;
  onCancelJob?: (jobId: string) => void;
  onBulkRetry?: (jobIds: string[]) => void;
  onBulkCancel?: (jobIds: string[]) => void;
}

export const JobsPage: React.FC<JobsPageProps> = ({
  data,
  filters,
  onFilterChange,
  hasNext = false,
  hasPrev = false,
  onNext,
  onPrev,
  onOpenJob,
  onRetryJob,
  onCancelJob,
  onBulkRetry,
  onBulkCancel,
}) => {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  if (data.isLoading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--jobinn-space-4, 16px)' }}>
        <Skeleton width="160px" height="32px" />
        <Skeleton width="100%" height="48px" />
        <Skeleton width="100%" height="320px" />
      </div>
    );
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--jobinn-space-4, 16px)',
        maxWidth: '1200px',
      }}
    >
      <PageHeader
        title="Jobs"
        description="Filter, search, inspect execution history, and trigger recovery actions."
      />

      <JobsFilterBar
        filters={filters}
        onFilterChange={onFilterChange}
      />

      <JobsBulkActions
        selectedCount={selectedIds.length}
        onBulkRetry={() => onBulkRetry && onBulkRetry(selectedIds)}
        onBulkCancel={() => onBulkCancel && onBulkCancel(selectedIds)}
      />

      <JobsTable
        jobs={data.items}
        selectedIds={selectedIds}
        onSelectionChange={setSelectedIds}
        onOpenJob={onOpenJob}
        onRetryJob={onRetryJob}
        onCancelJob={onCancelJob}
      />

      {(hasNext || hasPrev) && onNext && onPrev && (
        <div style={{ marginTop: 'var(--jobinn-space-4, 16px)' }}>
          <Pagination
            hasNext={hasNext}
            hasPrev={hasPrev}
            onNext={onNext}
            onPrev={onPrev}
            totalCount={data.totalCount}
          />
        </div>
      )}
    </div>
  );
};
