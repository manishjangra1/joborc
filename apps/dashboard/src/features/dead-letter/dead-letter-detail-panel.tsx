'use client';

import * as React from 'react';
import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  AlertOctagon,
  Copy,
  Check,
  ExternalLink,
  Loader2,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/status-badge';
import { formatRelativeTime, truncateId } from '@/lib/format';
import { jobsApi } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';
import type { DeadLetterJob } from '@/types/models';
import Link from 'next/link';
import { cn } from '@/lib/utils';

interface DeadLetterDetailPanelProps {
  job: DeadLetterJob;
  orgId: string;
  projectId: string;
  onClose: () => void;
  onReplaySuccess?: () => void;
}

export function DeadLetterDetailPanel({
  job,
  orgId,
  projectId,
  onClose,
  onReplaySuccess,
}: DeadLetterDetailPanelProps) {
  const queryClient = useQueryClient();
  const tenant = { orgId, projectId };
  const [copied, setCopied] = useState(false);

  const replayMutation = useMutation({
    mutationFn: () => jobsApi.replay(job.jobId, tenant),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.deadLetter.all(orgId, projectId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.jobs.all(orgId, projectId) });
      onReplaySuccess?.();
    },
  });

  const cancelMutation = useMutation({
    mutationFn: () => jobsApi.cancel(job.jobId, tenant),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.deadLetter.all(orgId, projectId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.jobs.all(orgId, projectId) });
      onClose();
    },
  });

  const handleCopy = (text: string) => {
    void navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="flex h-full flex-col rounded-lg border border-border bg-surface">
      {/* Panel Header */}
      <div className="flex items-center justify-between border-b border-border/80 p-3.5">
        <div className="flex items-center gap-2">
          <AlertOctagon className="h-4 w-4 text-danger" />
          <div>
            <div className="flex items-center gap-1.5 font-mono text-xs">
              <span className="font-semibold text-fg">{job.jobId}</span>
              <button
                type="button"
                onClick={() => handleCopy(job.jobId)}
                className="text-fg-muted hover:text-fg"
                title="Copy job ID"
              >
                {copied ? <Check className="h-3 w-3 text-success" /> : <Copy className="h-3 w-3" />}
              </button>
            </div>
            <span className="text-[11px] text-fg-muted font-mono">{job.jobType || 'job'}</span>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="sm"
            onClick={() => replayMutation.mutate()}
            disabled={replayMutation.isPending}
            className="h-7 gap-1 px-2 text-xs font-mono"
          >
            {replayMutation.isPending ? (
              <Loader2 className="h-3 w-3 animate-spin text-brand" />
            ) : (
              <RotateCcw className="h-3 w-3 text-brand" />
            )}
            <span>Replay</span>
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => cancelMutation.mutate()}
            disabled={cancelMutation.isPending}
            className="h-7 w-7 p-0 text-fg-muted hover:text-danger"
            title="Cancel / Discard"
          >
            {cancelMutation.isPending ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <Trash2 className="h-3 w-3" />
            )}
          </Button>

          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-fg-muted hover:bg-surface-elevated hover:text-fg"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Meta Specs Strip */}
      <div className="grid grid-cols-2 divide-x divide-border border-b border-border/60 bg-surface-elevated/20 sm:grid-cols-4">
        <div className="p-3">
          <span className="text-[10px] font-mono uppercase tracking-wider text-fg-muted">Queue</span>
          <div className="mt-1 font-mono text-xs text-fg">{job.queueId || 'default'}</div>
        </div>

        <div className="p-3">
          <span className="text-[10px] font-mono uppercase tracking-wider text-fg-muted">Attempts</span>
          <div className="mt-1 font-mono text-xs font-semibold text-danger">
            {job.attemptCount ?? '—'}
          </div>
        </div>

        <div className="p-3">
          <span className="text-[10px] font-mono uppercase tracking-wider text-fg-muted">Reason Code</span>
          <div className="mt-1 truncate font-mono text-xs text-fg">{job.reasonCode || 'MAX_ATTEMPTS'}</div>
        </div>

        <div className="p-3">
          <span className="text-[10px] font-mono uppercase tracking-wider text-fg-muted">Dead Lettered</span>
          <div className="mt-1 font-mono text-xs text-fg-secondary">
            {job.deadLetteredAt ? formatRelativeTime(job.deadLetteredAt) : '—'}
          </div>
        </div>
      </div>

      {/* Failure Diagnostic Details */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-wider text-fg-muted block mb-1.5">
            Failure Diagnostics & Stack Trace
          </span>
          <div className="rounded-md border border-danger/30 bg-surface-elevated p-3 font-mono text-xs leading-relaxed text-danger">
            {job.reasonDetail || job.reasonCode || 'Job failed and exceeded maximum retry policy without recovery.'}
          </div>
        </div>

        {job.lastAttemptId && (
          <div className="font-mono text-xs">
            <span className="text-fg-muted">Last Attempt ID: </span>
            <span className="text-fg-secondary">{job.lastAttemptId}</span>
          </div>
        )}

        <div className="pt-2">
          <Link
            href={`/app/jobs?jobId=${encodeURIComponent(job.jobId)}`}
            className="inline-flex items-center gap-1.5 text-xs font-mono text-brand hover:underline"
          >
            <span>Inspect full job lifecycle & logs</span>
            <ExternalLink className="h-3 w-3" />
          </Link>
        </div>
      </div>
    </div>
  );
}
