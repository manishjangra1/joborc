'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Clock,
  GitFork,
  PauseCircle,
  Play,
  RotateCcw,
  Sparkles,
  Workflow as WorkflowIcon,
  XCircle,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatDurationMs, formatNumber } from '@/lib/format';
import type { Workflow } from '@/types/models';
import { cn } from '@/lib/utils';

interface WorkflowHealthProps {
  workflows?: Workflow[];
}

export function WorkflowHealth({ workflows = [] }: WorkflowHealthProps) {
  const [retryingId, setRetryingId] = React.useState<string | null>(null);

  const handleRetry = (wfId: string) => {
    setRetryingId(wfId);
    setTimeout(() => {
      setRetryingId(null);
    }, 1200);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <GitFork className="h-4 w-4 text-fg-secondary" />
          <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-fg">
            Workflow Health &amp; Pipeline DAGs
          </h3>
        </div>
        <Link
          href="/app/workflows"
          className="text-xs font-medium text-fg-secondary hover:text-fg flex items-center gap-1"
        >
          View All Workflows <ChevronRight className="h-3 w-3" />
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
        {workflows.map((wf) => {
          const isDegraded = wf.status === 'degraded';
          const isPaused = wf.status === 'paused';
          const isRetrying = retryingId === wf.id;

          return (
            <div
              key={wf.id}
              className={cn(
                'group flex flex-col justify-between rounded-xl border bg-surface p-4 transition-all shadow-card hover:border-border-strong',
                isDegraded
                  ? 'border-warning/40 bg-warning/[0.02]'
                  : isPaused
                    ? 'border-border opacity-85'
                    : 'border-border',
              )}
            >
              <div className="space-y-3">
                {/* Header */}
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <p className="font-semibold text-sm text-fg leading-tight">
                      {wf.name}
                    </p>
                    <p className="text-[11px] font-mono text-fg-muted">
                      {wf.runsToday ? `${formatNumber(wf.runsToday)} runs today` : 'Scheduled runs'}
                    </p>
                  </div>

                  <Badge
                    variant={
                      isDegraded ? 'warning' : isPaused ? 'muted' : 'success'
                    }
                    className="capitalize text-[10px]"
                  >
                    {wf.status}
                  </Badge>
                </div>

                {/* Step DAG Pipeline Visualizer */}
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between text-[10px] font-mono text-fg-muted">
                    <span>Pipeline Steps ({wf.steps})</span>
                    <span>{wf.successRate ?? 99.8}% Success</span>
                  </div>

                  <div className="flex items-center gap-1">
                    {wf.stepDetails ? (
                      wf.stepDetails.map((step, idx) => (
                        <div
                          key={step.name}
                          className="group/step relative flex-1"
                          title={`${step.name} — ${step.status}`}
                        >
                          <div
                            className={cn(
                              'h-2 rounded-sm transition-all',
                              step.status === 'succeeded'
                                ? 'bg-success'
                                : step.status === 'running'
                                  ? 'bg-info animate-pulse'
                                  : step.status === 'failed'
                                    ? 'bg-danger'
                                    : 'bg-surface-elevated border border-border',
                            )}
                          />
                        </div>
                      ))
                    ) : (
                      Array.from({ length: wf.steps }).map((_, i) => (
                        <div
                          key={i}
                          className="h-2 flex-1 rounded-sm bg-success"
                        />
                      ))
                    )}
                  </div>

                  {/* Step status legend */}
                  {wf.stepDetails && (
                    <div className="text-[11px] font-mono text-fg-secondary truncate">
                      {wf.stepDetails.find((s) => s.status === 'failed') ? (
                        <span className="text-danger flex items-center gap-1">
                          <XCircle className="h-3 w-3 shrink-0" /> Failed at: Stripe Charge (timeout)
                        </span>
                      ) : wf.stepDetails.find((s) => s.status === 'running') ? (
                        <span className="text-info flex items-center gap-1">
                          <Clock className="h-3 w-3 shrink-0" /> Running step: CLIP Embedding
                        </span>
                      ) : (
                        <span className="text-fg-muted flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3 shrink-0 text-success" /> All steps healthy
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Bottom Footer Actions */}
              <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs">
                <span className="font-mono text-[11px] text-fg-muted">
                  {wf.activeJobs ? `${wf.activeJobs} jobs active` : '0 active'}
                </span>

                {isDegraded ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleRetry(wf.id)}
                    disabled={isRetrying}
                    className="h-6 gap-1 text-[11px] text-warning border-warning/30 hover:bg-warning/10"
                  >
                    <RotateCcw className={cn('h-3 w-3', isRetrying && 'animate-spin')} />
                    Retry Step
                  </Button>
                ) : (
                  <Link
                    href={`/app/workflows`}
                    className="text-[11px] text-fg-secondary hover:text-fg flex items-center gap-0.5"
                  >
                    View DAG <ChevronRight className="h-3 w-3" />
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
