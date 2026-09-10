'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Copy,
  Cpu,
  HardDrive,
  Layers,
  Pause,
  Play,
  Radio,
  RefreshCw,
  RotateCcw,
  Search,
  Server,
  SlidersHorizontal,
  XCircle,
  Zap,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { JobStatusBadge, WorkerStatusBadge } from '@/components/ui/status-badge';
import { formatDurationMs, formatRelativeTime } from '@/lib/format';
import type { Job, Worker } from '@/types/models';
import { cn } from '@/lib/utils';

interface LiveActivityStreamProps {
  initialJobs?: Job[];
  workers?: Worker[];
}

export function LiveActivityStream({
  initialJobs = [],
  workers: initialWorkers = [],
}: LiveActivityStreamProps) {
  const [jobs, setJobs] = React.useState<Job[]>(initialJobs || []);
  const [workers, setWorkers] = React.useState<Worker[]>(initialWorkers || []);
  const [isStreaming, setIsStreaming] = React.useState(true);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [selectedJob, setSelectedJob] = React.useState<Job | null>(null);
  const [restartingWorkerId, setRestartingWorkerId] = React.useState<string | null>(null);

  // Real-time animated job simulation interval
  React.useEffect(() => {
    if (!isStreaming) return;

    const jobTemplates = [
      { jobType: 'email.send', queue: 'default', workerId: 'wkr_edge_01', payload: { to: 'user_live@jobinn.io', template: 'order_receipt' } },
      { jobType: 'image.resize', queue: 'media', workerId: 'wkr_media_02', payload: { assetId: 'ast_hd_4k', width: 1920 } },
      { jobType: 'ai.embedding', queue: 'media', workerId: 'wkr_media_02', payload: { chunkCount: 32, model: 'text-embedding-3' } },
      { jobType: 'webhook.deliver', queue: 'webhooks', workerId: 'wkr_edge_02', payload: { event: 'user.signup', url: 'https://api.partner.io/v1/webhook' } },
      { jobType: 'sync.customer_crm', queue: 'critical', workerId: 'wkr_edge_01', payload: { records: 48, syncMode: 'incremental' } },
    ];

    const interval = setInterval(() => {
      const template = jobTemplates[Math.floor(Math.random() * jobTemplates.length)];
      const randomDuration = Math.floor(Math.random() * 600) + 120;
      const isSuccess = Math.random() > 0.1;
      const newJob: Job = {
        id: `job_01HQ${Math.random().toString(36).substring(2, 10).toUpperCase()}`,
        jobType: template.jobType,
        queue: template.queue,
        status: isSuccess ? 'succeeded' : 'running',
        attempts: 1,
        maxAttempts: 3,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        durationMs: randomDuration,
        payload: template.payload,
        workerId: template.workerId,
      };

      setJobs((prev) => [newJob, ...prev.slice(0, 14)]);
    }, 4500);

    return () => clearInterval(interval);
  }, [isStreaming]);

  const handleCopyId = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard?.writeText(id);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleRestartWorker = (workerId: string) => {
    setRestartingWorkerId(workerId);
    setTimeout(() => {
      setWorkers((prev) =>
        prev.map((w) =>
          w.id === workerId ? { ...w, status: 'online', lastHeartbeatAt: new Date().toISOString() } : w,
        ),
      );
      setRestartingWorkerId(null);
    }, 1200);
  };

  const filteredJobs = jobs.filter(
    (j) =>
      j.jobType.toLowerCase().includes(searchQuery.toLowerCase()) ||
      j.queue.toLowerCase().includes(searchQuery.toLowerCase()) ||
      j.id.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* LEFT: Live Job Stream (7 Cols on Desktop) */}
      <div className="flex flex-col rounded-xl border border-border bg-surface shadow-card lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-2 w-2 relative">
              {isStreaming ? (
                <>
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-success" />
                </>
              ) : (
                <span className="relative inline-flex rounded-full h-2 w-2 bg-fg-muted" />
              )}
            </span>
            <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-fg">
              Live Ingest Stream
            </h3>
            <span className="rounded bg-surface-elevated px-1.5 py-0.5 text-[10px] font-mono text-fg-muted border border-border">
              {filteredJobs.length} events
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-fg-muted" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter stream…"
                className="h-7 w-28 sm:w-36 rounded-md border border-border bg-surface-elevated pl-7 pr-2 text-xs text-fg placeholder:text-fg-muted focus:border-brand focus:outline-none"
              />
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsStreaming(!isStreaming)}
              className="h-7 gap-1 px-2 text-xs"
            >
              {isStreaming ? (
                <>
                  <Pause className="h-3 w-3 text-fg-muted" />
                  <span className="hidden sm:inline">Pause</span>
                </>
              ) : (
                <>
                  <Play className="h-3 w-3 text-success" />
                  <span className="hidden sm:inline">Resume</span>
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Stream List */}
        <div className="divide-y divide-border/60 max-h-[460px] overflow-y-auto font-mono text-xs">
          {filteredJobs.map((job) => {
            const isSelected = selectedJob?.id === job.id;
            return (
              <div
                key={job.id}
                onClick={() => setSelectedJob(isSelected ? null : job)}
                className={cn(
                  'group flex cursor-pointer items-center justify-between gap-3 px-4 py-2.5 transition-colors hover:bg-surface-elevated/70',
                  isSelected && 'bg-surface-elevated',
                )}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="shrink-0">
                    <JobStatusBadge status={job.status} />
                  </div>

                  <span className="font-semibold text-fg tracking-tight truncate max-w-[140px] sm:max-w-[180px]">
                    {job.jobType}
                  </span>

                  <span className="hidden md:inline-flex rounded bg-surface-elevated px-1.5 py-0.5 text-[10px] text-fg-secondary border border-border">
                    {job.queue}
                  </span>

                  {job.workerId && (
                    <span className="hidden lg:inline text-[11px] text-fg-muted">
                      via {job.workerId}
                    </span>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2 text-right">
                  {job.durationMs ? (
                    <span className="text-[11px] text-fg-secondary font-mono">
                      {formatDurationMs(job.durationMs)}
                    </span>
                  ) : null}

                  <button
                    type="button"
                    onClick={(e) => handleCopyId(job.id, e)}
                    className="hidden sm:inline-flex items-center gap-1 rounded px-1 py-0.5 text-[10px] text-fg-muted hover:text-fg hover:bg-surface-elevated transition-colors"
                    title="Copy Job ID"
                  >
                    {copiedId === job.id ? (
                      <Check className="h-3 w-3 text-success" />
                    ) : (
                      <Copy className="h-3 w-3 opacity-60 group-hover:opacity-100" />
                    )}
                    <span className="hidden xl:inline">{job.id.slice(0, 10)}…</span>
                  </button>

                  <span className="text-[11px] text-fg-muted" suppressHydrationWarning>
                    {formatRelativeTime(job.createdAt)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Selected Job Payload Drawer Preview */}
        {selectedJob && (
          <div className="border-t border-border bg-surface-elevated p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="font-mono text-xs font-semibold text-fg">
                Job Details: {selectedJob.id}
              </span>
              <Link
                href={`/app/jobs/${selectedJob.id}`}
                className="text-xs text-brand font-medium hover:underline flex items-center gap-1"
              >
                Full Details <ChevronRight className="h-3 w-3" />
              </Link>
            </div>
            <pre className="rounded bg-surface p-2.5 text-[11px] font-mono text-fg overflow-x-auto border border-border">
              {JSON.stringify(
                {
                  id: selectedJob.id,
                  type: selectedJob.jobType,
                  queue: selectedJob.queue,
                  status: selectedJob.status,
                  attempts: `${selectedJob.attempts}/${selectedJob.maxAttempts}`,
                  durationMs: selectedJob.durationMs,
                  workerId: selectedJob.workerId,
                  payload: selectedJob.payload,
                },
                null,
                2,
              )}
            </pre>
          </div>
        )}
      </div>

      {/* RIGHT: Worker Fleet Console (5 Cols on Desktop) */}
      <div className="flex flex-col rounded-xl border border-border bg-surface shadow-card lg:col-span-5">
        <div className="flex items-center justify-between border-b border-border px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2">
            <Server className="h-4 w-4 text-fg-secondary" />
            <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-fg">
              Worker Fleet
            </h3>
          </div>
          <Link
            href="/app/workers"
            className="text-xs font-medium text-fg-secondary hover:text-fg flex items-center gap-1"
          >
            All Workers <ChevronRight className="h-3 w-3" />
          </Link>
        </div>

        {/* Worker Cards / Rows */}
        <div className="divide-y divide-border/60 max-h-[460px] overflow-y-auto p-2">
          {workers.map((worker) => {
            const isRestarting = restartingWorkerId === worker.id;
            const cpu = worker.cpuUsage ?? 45;
            const mem = worker.memoryUsage ?? 60;
            const activeRatio = `${worker.activeJobs}/${worker.concurrency}`;

            return (
              <div
                key={worker.id}
                className="rounded-lg p-3 transition-colors hover:bg-surface-elevated/60 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <WorkerStatusBadge status={worker.status} />
                    <div>
                      <p className="font-mono text-xs font-semibold text-fg">
                        {worker.name}
                      </p>
                      <p className="text-[11px] text-fg-muted font-mono">
                        {worker.region ?? 'us-east-1'} • v{worker.version ?? '2.4.1'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-xs font-semibold text-fg">
                      {activeRatio} <span className="text-[10px] text-fg-muted font-normal">slots</span>
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleRestartWorker(worker.id)}
                      disabled={isRestarting}
                      className="h-6 w-6 text-fg-muted hover:text-fg"
                      title="Restart Worker"
                    >
                      <RotateCcw className={cn('h-3 w-3', isRestarting && 'animate-spin text-warning')} />
                    </Button>
                  </div>
                </div>

                {/* Resource Meters */}
                <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
                  {/* CPU Meter */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-fg-muted">
                      <span className="flex items-center gap-1">
                        <Cpu className="h-3 w-3" /> CPU
                      </span>
                      <span className={cpu > 75 ? 'text-warning font-semibold' : 'text-fg'}>
                        {cpu}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-surface-elevated overflow-hidden border border-border">
                      <div
                        className={cn(
                          'h-full rounded-full transition-all',
                          cpu > 80 ? 'bg-danger' : cpu > 60 ? 'bg-warning' : 'bg-success',
                        )}
                        style={{ width: `${cpu}%` }}
                      />
                    </div>
                  </div>

                  {/* Memory Meter */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-fg-muted">
                      <span className="flex items-center gap-1">
                        <HardDrive className="h-3 w-3" /> Mem
                      </span>
                      <span className={mem > 80 ? 'text-warning font-semibold' : 'text-fg'}>
                        {mem}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-surface-elevated overflow-hidden border border-border">
                      <div
                        className={cn(
                          'h-full rounded-full transition-all',
                          mem > 85 ? 'bg-danger' : mem > 70 ? 'bg-warning' : 'bg-info',
                        )}
                        style={{ width: `${mem}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Queues subscribed tags */}
                <div className="flex flex-wrap items-center gap-1 pt-0.5">
                  <span className="text-[10px] text-fg-muted uppercase tracking-wider">Queues:</span>
                  {worker.queues.map((q) => (
                    <span
                      key={q}
                      className="rounded bg-surface-elevated px-1.5 py-0.2 text-[10px] font-mono text-fg-secondary border border-border"
                    >
                      {q}
                    </span>
                  ))}
                  <span className="ml-auto text-[10px] text-fg-muted" suppressHydrationWarning>
                    Heartbeat {formatRelativeTime(worker.lastHeartbeatAt)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
