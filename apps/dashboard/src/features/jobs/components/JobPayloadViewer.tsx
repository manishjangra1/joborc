import React from 'react';
import { CodeBlock, Badge } from '@jobinn/ui';
import type { JobDetailVM } from '../view-models/jobsVM.js';

export interface JobPayloadViewerProps {
  job: JobDetailVM;
  className?: string;
}

export const JobPayloadViewer: React.FC<JobPayloadViewerProps> = ({
  job,
  className,
}) => {
  const payloadStr = job.payloadInline
    ? JSON.stringify(job.payloadInline, null, 2)
    : job.payloadRef
      ? JSON.stringify({ blobstoreRef: job.payloadRef }, null, 2)
      : 'null';

  const resultStr = job.result ? JSON.stringify(job.result, null, 2) : null;
  const errorStr = job.error ? JSON.stringify(job.error, null, 2) : null;

  return (
    <div className={className} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--jobinn-space-4, 16px)' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--jobinn-space-2, 8px)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--jobinn-space-2, 8px)' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 600, margin: 0 }}>Payload</h3>
          {job.payloadRef && <Badge tone="neutral" size="sm">Offloaded (Blobstore)</Badge>}
        </div>
        <CodeBlock code={payloadStr} language="json" />
      </div>

      {resultStr && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--jobinn-space-2, 8px)' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 600, margin: 0, color: 'var(--jobinn-color-success)' }}>
            Execution Result
          </h3>
          <CodeBlock code={resultStr} language="json" />
        </div>
      )}

      {errorStr && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--jobinn-space-2, 8px)' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 600, margin: 0, color: 'var(--jobinn-color-danger)' }}>
            Execution Error
          </h3>
          <CodeBlock code={errorStr} language="json" />
        </div>
      )}
    </div>
  );
};
