import React, { useState, useEffect } from 'react';
import { JobDetailsPage } from '../../../features/jobs/components/JobDetailsPage.js';
import { fetchJobDetail, retryJob, cancelJob } from '../../../features/jobs/api.js';
import type { JobDetailVM } from '../../../features/jobs/view-models/jobsVM.js';
import { JobEventSubscriber, type JobEventPayload } from '../../../shared/lib/sse-client.js';
import { getSession } from '../../../shared/lib/session.js';

export interface PageProps {
  params: {
    jobId: string;
  };
}

export default function Page({ params }: PageProps) {
  const session = getSession();
  const jobId = params.jobId;
  const [job, setJob] = useState<JobDetailVM>({
    id: jobId,
    queueName: 'default',
    jobType: 'loading...',
    status: 'queued',
    priority: 0,
    attempts: 0,
    maxAttempts: 3,
    timeoutMs: 30000,
    createdAt: new Date().toISOString(),
    attemptHistory: [],
    isLoading: true,
  });
  const [sseEvent, setSseEvent] = useState<JobEventPayload | null>(null);

  const loadJob = () => {
    fetchJobDetail(session.project.id, jobId)
      .then((res) => setJob(res))
      .catch((err: Error) =>
        setJob((prev) => ({
          ...prev,
          isLoading: false,
          apiError: err.message,
        }))
      );
  };

  useEffect(() => {
    loadJob();

    // Subscribe to SSE updates
    const subscriber = new JobEventSubscriber(jobId);
    const unsubscribe = subscriber.subscribe((evt) => {
      setSseEvent(evt);
    });

    return () => {
      unsubscribe();
    };
  }, [session.project.id, jobId]);

  const handleRetry = async () => {
    await retryJob(session.project.id, jobId);
    loadJob();
  };

  const handleCancel = async () => {
    await cancelJob(session.project.id, jobId);
    loadJob();
  };

  return (
    <JobDetailsPage
      initialJob={job}
      onRetry={handleRetry}
      onCancel={handleCancel}
      sseEvent={sseEvent}
    />
  );
}
