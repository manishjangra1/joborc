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
    <div className="h-full flex flex-col rounded-lg border border-border bg-surface text-fg overflow-hidden shadow-sm">
      {/* Panel Header */}
      <div className="shrink-0 flex items-center justify-between border-b border-border px-4 py-3 bg-surface-elevated/30">
        <div className="flex items-center gap-2 min-w-0 pr-2">
          <AlertOctagon className="h-4 w-4 text-danger shrink-0" />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 font-mono text-xs">
              <span className="font-semibold text-fg truncate" title={job.jobId}>
                {truncateId(job.jobId, 8, 4)}
              </span>
              <button
                type="button"
                onClick={() => handleCopy(job.jobId)}
                className="text-fg-muted hover:text-fg shrink-0 cursor-pointer"
                title="Copy job ID"
              >
                {copied ? <Check className="h-3 w-3 text-success" /> : <Copy className="h-3 w-3" />}
              </button>
            </div>
            <span className="text-[11px] text-fg-muted font-mono truncate block" title={job.jobType || 'job'}>
              {job.jobType || 'job'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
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
            className="rounded p-1 text-fg-muted hover:bg-surface-elevated hover:text-fg transition-colors cursor-pointer"
            aria-label="Close details"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Meta Specs Grid (2x2 clean layout for side drawer) */}
      <div className="shrink-0 grid grid-cols-2 divide-x divide-y divide-border border-b border-border/60 bg-surface-elevated/20">
        <div className="p-3 min-w-0">
          <span className="text-[10px] font-mono uppercase tracking-wider text-fg-muted">Queue</span>
          <div className="mt-1 font-mono text-xs text-fg truncate" title={job.queueId || 'default'}>
            {job.queueId ? truncateId(job.queueId, 8, 4) : 'default'}
          </div>
        </div>

        <div className="p-3 min-w-0 border-t-0">
          <span className="text-[10px] font-mono uppercase tracking-wider text-fg-muted">Attempts</span>
          <div className="mt-1 font-mono text-xs font-semibold text-danger">
            {job.attemptCount ?? '—'}
          </div>
        </div>

        <div className="p-3 min-w-0">
          <span className="text-[10px] font-mono uppercase tracking-wider text-fg-muted">Reason Code</span>
          <div className="mt-1 truncate font-mono text-xs text-fg" title={job.reasonCode || 'MAX_ATTEMPTS'}>
            {job.reasonCode || 'MAX_ATTEMPTS'}
          </div>
        </div>

        <div className="p-3 min-w-0">
          <span className="text-[10px] font-mono uppercase tracking-wider text-fg-muted">Dead Lettered</span>
          <div className="mt-1 font-mono text-xs text-fg-secondary truncate">
            {job.deadLetteredAt ? formatRelativeTime(job.deadLetteredAt) : '—'}
          </div>
        </div>
      </div>

      {/* Failure Diagnostic Details */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 overscroll-contain min-w-0">
        <div className="min-w-0">
          <span className="text-[11px] font-mono uppercase tracking-wider text-fg-muted block mb-1.5">
            Failure Diagnostics & Stack Trace
          </span>
          <div className="rounded-md border border-danger/30 bg-surface-elevated p-3 font-mono text-xs leading-relaxed text-danger break-words whitespace-pre-wrap max-h-60 overflow-y-auto">
            {job.reasonDetail || job.reasonCode || 'Job failed and exceeded maximum retry policy without recovery.'}
          </div>
        </div>

        {job.lastAttemptId && (
          <div className="font-mono text-xs flex items-center gap-1.5 min-w-0">
            <span className="text-fg-muted shrink-0">Last Attempt ID:</span>
            <span className="text-fg-secondary truncate" title={job.lastAttemptId}>
              {truncateId(job.lastAttemptId, 8, 6)}
            </span>
            <button
              type="button"
              onClick={() => handleCopy(job.lastAttemptId!)}
              className="text-fg-muted hover:text-fg shrink-0 cursor-pointer ml-1"
              title="Copy attempt ID"
            >
              <Copy className="h-3 w-3" />
            </button>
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
