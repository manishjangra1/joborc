import React, { useState, useEffect } from 'react';
import { Skeleton, ErrorState } from '@jobinn/ui';
import type { JobDetailVM } from '../view-models/jobsVM.js';
import type { JobEventPayload } from '../../../shared/lib/sse-client.js';
import { JobHeader } from './JobHeader.js';
import { JobSummaryDataList } from './JobSummaryDataList.js';
import { JobPayloadViewer } from './JobPayloadViewer.js';
import { JobAttemptsTimeline } from './JobAttemptsTimeline.js';

export interface JobDetailsPageProps {
  initialJob: JobDetailVM;
  onRetry?: () => Promise<void>;
  onCancel?: () => Promise<void>;
  onBack?: () => void;
  sseEvent?: JobEventPayload | null;
}

export const JobDetailsPage: React.FC<JobDetailsPageProps> = ({
  initialJob,
  onRetry,
  onCancel,
  onBack,
  sseEvent,
}) => {
  const [job, setJob] = useState<JobDetailVM>(initialJob);

  useEffect(() => {
    setJob(initialJob);
  }, [initialJob]);

  // Merge live SSE event when received
  useEffect(() => {
    if (sseEvent && sseEvent.jobId === job.id) {
      setJob((prev) => {
        const next = { ...prev, status: sseEvent.status };
        if (sseEvent.attemptNumber) {
          const exists = next.attemptHistory.find((a) => a.attemptNumber === sseEvent.attemptNumber);
          if (exists) {
            next.attemptHistory = next.attemptHistory.map((a) =>
              a.attemptNumber === sseEvent.attemptNumber
                ? {
                    ...a,
                    status: sseEvent.status === 'succeeded' ? 'completed' : sseEvent.status === 'failed' ? 'failed' : 'running',
                    finishedAt: sseEvent.status === 'succeeded' || sseEvent.status === 'failed' ? sseEvent.timestamp : a.finishedAt,
                    error: sseEvent.error || a.error,
                  }
                : a
            );
          } else {
            next.attemptHistory = [
              ...next.attemptHistory,
              {
                attemptNumber: sseEvent.attemptNumber,
                workerId: sseEvent.workerId || 'worker-dynamic',
                status: sseEvent.status === 'succeeded' ? 'completed' : sseEvent.status === 'failed' ? 'failed' : 'running',
                startedAt: sseEvent.timestamp,
                error: sseEvent.error,
              },
            ];
          }
        }
        return next;
      });
    }
  }, [sseEvent, job.id]);

  if (job.isLoading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--jobinn-space-4, 16px)' }}>
        <Skeleton width="240px" height="36px" />
        <Skeleton width="100%" height="90px" />
        <Skeleton width="100%" height="200px" />
      </div>
    );
  }

  if (job.apiError) {
    return (
      <ErrorState
        title="Failed to load job details"
        message={job.apiError}
        onRetry={onBack || (() => { if (typeof window !== 'undefined') window.location.href = '/jobs'; })}
      />
    );
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--jobinn-space-6, 24px)',
        maxWidth: '1200px',
      }}
    >
      <JobHeader
        job={job}
        onRetry={onRetry}
        onCancel={onCancel}
        onBack={onBack}
      />

      <JobSummaryDataList job={job} />

      <JobAttemptsTimeline attempts={job.attemptHistory} />

      <JobPayloadViewer job={job} />
    </div>
  );
};
