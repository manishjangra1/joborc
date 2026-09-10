import React, { useState, useEffect } from 'react';
import { JobsPage } from '../../features/jobs/components/JobsPage.js';
import { fetchJobs, retryJob, cancelJob, bulkRetryJobs, bulkCancelJobs } from '../../features/jobs/api.js';
import type { JobsListVM, JobsFilterState } from '../../features/jobs/view-models/jobsVM.js';
import { getSession } from '../../shared/lib/session.js';

export default function Page() {
  const session = getSession();
  const [filters, setFilters] = useState<JobsFilterState>({ status: 'all', search: '', queue: '' });
  const [data, setData] = useState<JobsListVM>({
    items: [],
    isLoading: true,
  });

  const loadJobs = () => {
    setData((prev) => ({ ...prev, isLoading: true }));
    fetchJobs(session.project.id, filters)
      .then((res) => {
        setData({
          items: res.items,
          nextCursor: res.nextCursor,
          isLoading: false,
        });
      })
      .catch((err: Error) => {
        setData({
          items: [],
          isLoading: false,
          error: err.message,
        });
      });
  };

  useEffect(() => {
    loadJobs();
  }, [session.project.id, filters]);

  const handleRetryJob = async (jobId: string) => {
    await retryJob(session.project.id, jobId);
    loadJobs();
  };

  const handleCancelJob = async (jobId: string) => {
    await cancelJob(session.project.id, jobId);
    loadJobs();
  };

  const handleBulkRetry = async (jobIds: string[]) => {
    await bulkRetryJobs(session.project.id, jobIds);
    loadJobs();
  };

  const handleBulkCancel = async (jobIds: string[]) => {
    await bulkCancelJobs(session.project.id, jobIds);
    loadJobs();
  };

  return (
    <JobsPage
      data={data}
      filters={filters}
      onFilterChange={setFilters}
      onRetryJob={handleRetryJob}
      onCancelJob={handleCancelJob}
      onBulkRetry={handleBulkRetry}
      onBulkCancel={handleBulkCancel}
    />
  );
}
