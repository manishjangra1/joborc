'use client';

import * as React from 'react';
import { useState } from 'react';
import Link from 'next/link';
import {
  Check,
  Copy,
  Cpu,
  ExternalLink,
  Layers,
  RefreshCw,
  Server,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/status-badge';
import { formatNumber, formatRelativeTime, truncateId } from '@/lib/format';
import { ROUTES } from '@/config/routes';
import type { Worker } from '@/types/models';
import { cn } from '@/lib/utils';

interface WorkerDetailPanelProps {
  worker: Worker;
  onClose: () => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export function WorkerDetailPanel({
  worker,
  onClose,
  onRefresh,
  isRefreshing,
}: WorkerDetailPanelProps) {
  const [copiedId, setCopiedId] = useState(false);

  const isLive = worker.lastHeartbeatAt
    ? Date.now() - new Date(worker.lastHeartbeatAt).getTime() < 90000
    : false;

  const status = isLive
    ? (worker.activeJobCount || 0) > 0
      ? 'active'
      : 'idle'
    : 'offline';

  const handleCopy = (text: string) => {
    void navigator.clipboard.writeText(text);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 1500);
  };

  return (
    <div className="h-full flex flex-col rounded-lg border border-border bg-surface text-fg overflow-hidden shadow-sm">
      {/* Panel Header */}
      <div className="shrink-0 flex items-center justify-between border-b border-border px-4 py-3 bg-surface-elevated/30">
        <div className="flex items-center gap-2.5 min-w-0 pr-2">
          <Server className="h-4 w-4 text-brand shrink-0" />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 font-mono text-xs">
              <span className="font-semibold text-fg truncate" title={worker.id}>
                {truncateId(worker.id, 8, 4)}
              </span>
              <button
                type="button"
                onClick={() => handleCopy(worker.id)}
                className="text-fg-muted hover:text-fg shrink-0 cursor-pointer"
                title="Copy worker ID"
              >
                {copiedId ? <Check className="h-3 w-3 text-success" /> : <Copy className="h-3 w-3" />}
              </button>
            </div>
            <div className="flex items-center gap-2 mt-0.5">
              <StatusBadge status={status} />
              <span className="text-[11px] text-fg-muted font-mono truncate">
                {worker.version || 'v1.0.0'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {onRefresh && (
            <Button
              variant="outline"
              size="sm"
              onClick={onRefresh}
              disabled={isRefreshing}
              className="h-7 w-7 p-0"
              title="Refresh worker details"
            >
              <RefreshCw className={cn('h-3 w-3 text-fg-muted', isRefreshing && 'animate-spin text-brand')} />
            </Button>
          )}

          <Link
            href={`/app/workers/${encodeURIComponent(worker.id)}`}
            className="rounded p-1 text-fg-muted hover:bg-surface-elevated hover:text-fg transition-colors"
            title="Open full page"
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>

          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-fg-muted hover:bg-surface-elevated hover:text-fg transition-colors cursor-pointer"
            aria-label="Close worker details"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Meta Specs Grid (2x2 clean layout for side drawer) */}
      <div className="shrink-0 grid grid-cols-2 divide-x divide-y divide-border border-b border-border/60 bg-surface-elevated/20">
        <div className="p-3 min-w-0">
          <span className="text-[10px] font-mono uppercase tracking-wider text-fg-muted">Status</span>
          <div className="mt-1 font-mono text-xs font-semibold text-fg flex items-center gap-1.5">
            {isLive && (
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-success" />
              </span>
            )}
            <span>{isLive ? 'Connected' : 'Offline'}</span>
          </div>
        </div>

        <div className="p-3 min-w-0 border-t-0">
          <span className="text-[10px] font-mono uppercase tracking-wider text-fg-muted">Active Jobs</span>
          <div className="mt-1 font-mono text-xs font-semibold text-fg flex items-center gap-1">
            <Cpu className="h-3 w-3 text-brand" />
            <span>{formatNumber(worker.activeJobCount)}</span>
          </div>
        </div>

        <div className="p-3 min-w-0">
          <span className="text-[10px] font-mono uppercase tracking-wider text-fg-muted">Version</span>
          <div className="mt-1 font-mono text-xs text-fg truncate">
            {worker.version || 'v1.0.0'}
          </div>
        </div>

        <div className="p-3 min-w-0">
          <span className="text-[10px] font-mono uppercase tracking-wider text-fg-muted">Heartbeat</span>
          <div className="mt-1 font-mono text-xs text-fg-secondary truncate">
            {worker.lastHeartbeatAt ? formatRelativeTime(worker.lastHeartbeatAt) : 'Never'}
          </div>
        </div>
      </div>

      {/* Scrollable Details Section */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 overscroll-contain min-w-0">
        {/* Assigned Queues */}
        <div className="rounded-lg border border-border bg-surface p-3.5 space-y-2.5">
          <div className="flex items-center gap-2">
            <Layers className="h-3.5 w-3.5 text-brand" />
            <h3 className="text-xs font-semibold tracking-tight text-fg">Assigned Queues</h3>
          </div>
          {worker.queues.length === 0 ? (
            <p className="text-xs font-mono text-fg-muted">
              Worker listens globally across all registered queues.
            </p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {worker.queues.map((q) => (
                <Link
                  key={q}
                  href={`${ROUTES.queues}?queue=${encodeURIComponent(q)}`}
                  className="inline-flex items-center gap-1 rounded-md border border-border bg-surface-elevated px-2 py-0.5 font-mono text-[11px] text-fg hover:border-brand transition-colors"
                >
                  <span>{q}</span>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Runtime Diagnostics */}
        <div className="rounded-lg border border-border bg-surface p-3.5 space-y-2.5">
          <div className="flex items-center gap-2">
            <Cpu className="h-3.5 w-3.5 text-brand" />
            <h3 className="text-xs font-semibold tracking-tight text-fg">Runtime Diagnostics</h3>
          </div>
          <div className="space-y-2 font-mono text-xs">
            <div className="flex items-center justify-between border-b border-border/40 pb-1.5 min-w-0">
              <span className="text-fg-muted shrink-0">Node ID</span>
              <span className="text-fg truncate ml-2" title={worker.id}>
                {truncateId(worker.id, 10, 6)}
              </span>
            </div>
            <div className="flex items-center justify-between border-b border-border/40 pb-1.5">
              <span className="text-fg-muted">JobOrc Engine</span>
              <span className="text-fg">{worker.version || 'v1.0.0'}</span>
            </div>
            <div className="flex items-center justify-between border-b border-border/40 pb-1.5">
              <span className="text-fg-muted">Active Executions</span>
              <span className="text-fg font-semibold">{worker.activeJobCount} active jobs</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-fg-muted">Last Pulse</span>
              <span className="text-fg">
                {worker.lastHeartbeatAt ? formatRelativeTime(worker.lastHeartbeatAt) : '—'}
              </span>
            </div>
          </div>
        </div>

        {/* Quick link to jobs filtered by this worker's queues */}
        <div className="pt-1">
          <Link
            href={ROUTES.jobs}
            className="inline-flex items-center gap-1.5 text-xs font-mono text-brand hover:underline"
          >
            <span>View job execution stream</span>
            <ExternalLink className="h-3 w-3" />
          </Link>
        </div>
      </div>
    </div>
  );
}
