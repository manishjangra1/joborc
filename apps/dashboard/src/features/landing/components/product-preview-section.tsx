'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  ListTodo,
} from 'lucide-react';
import { BrowserFrame } from '@/components/ui/browser-frame';
import { StatusBadge } from '@/components/ui/status-badge';
import { cn } from '@/lib/utils';

export function ProductPreviewSection() {
  const [selectedQueue, setSelectedQueue] = useState('all');
  const [activeJob, setActiveJob] = useState('job_88a101');

  const jobs = [
    {
      id: 'job_88a101',
      name: 'billing.generateMonthlyInvoice',
      queue: 'billing-critical',
      status: 'completed' as const,
      attempts: '1 / 3',
      runtime: '142ms',
      time: '12s ago',
      payload: '{\n  "accountId": "acc_9941a",\n  "amountUsd": 2490.00,\n  "currency": "USD"\n}',
    },
    {
      id: 'job_88a102',
      name: 'embeddings.vectorizeDocument',
      queue: 'ai-workload',
      status: 'running' as const,
      attempts: '1 / 5',
      runtime: '540ms',
      time: '3s ago',
      payload: '{\n  "docId": "doc_3310",\n  "chunks": 48,\n  "model": "text-embedding-3"\n}',
    },
    {
      id: 'job_88a103',
      name: 'webhooks.sendCallbackNotification',
      queue: 'webhooks',
      status: 'failed' as const,
      attempts: '3 / 3',
      runtime: '1200ms',
      time: '45s ago',
      payload: '{\n  "url": "https://api.merchant.com/hook",\n  "event": "charge.success"\n}',
      error: 'HTTP 504 Gateway Timeout: Endpoint unresponsive after 1200ms.',
    },
    {
      id: 'job_88a104',
      name: 'reports.exportTransactionsCsv',
      queue: 'reports-batch',
      status: 'queued' as const,
      attempts: '0 / 3',
      runtime: '—',
      time: 'Just now',
      payload: '{\n  "dateRange": "2026-Q1",\n  "tenantId": "org_7712"\n}',
    },
  ];

  const currentJob = jobs.find((j) => j.id === activeJob) || jobs[0];

  return (
    <section className="relative py-20 sm:py-28 border-b border-border/60 bg-surface-elevated">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-10">
        <div className="text-center max-w-3xl mx-auto mb-14 sm:mb-18 space-y-3">
          <span className="text-[11px] font-mono font-semibold uppercase tracking-[0.2em] text-fg-muted">
            CONSOLE EXPERIENCE
          </span>
          <h2 className="text-2xl font-bold tracking-tight text-fg sm:text-3xl lg:text-4xl leading-tight">
            Designed for deep diagnosis. Built for scale.
          </h2>
          <p className="text-sm text-fg-secondary sm:text-base leading-relaxed">
            Inspect real-time queues, examine execution payloads, debug exceptions, and trigger instant replays in an uncompromising ops console.
          </p>
        </div>

        {/* Browser Frame with real dashboard layout */}
        <BrowserFrame url="app.jobinn.dev/jobs" badgeText="PRODUCTION ENGINE">
          <div className="space-y-4">
            {/* Top metrics strip inside console */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="rounded-[var(--jobinn-radius-sm)] border border-border bg-surface p-3.5">
                <p className="text-[10px] font-mono uppercase tracking-wider text-fg-muted">Throughput</p>
                <p className="text-xl font-bold font-mono text-fg mt-1">12,480 <span className="text-[11px] text-fg-muted font-normal">/min</span></p>
                <p className="text-[10px] text-fg-muted font-mono mt-0.5">p99 = 4.2ms</p>
              </div>
              <div className="rounded-[var(--jobinn-radius-sm)] border border-border bg-surface p-3.5">
                <p className="text-[10px] font-mono uppercase tracking-wider text-fg-muted">Backlog</p>
                <p className="text-xl font-bold font-mono text-fg mt-1">28 <span className="text-[11px] text-fg-muted font-normal">in flight</span></p>
                <p className="text-[10px] text-success font-mono mt-0.5">0 delayed partitions</p>
              </div>
              <div className="rounded-[var(--jobinn-radius-sm)] border border-border bg-surface p-3.5">
                <p className="text-[10px] font-mono uppercase tracking-wider text-fg-muted">Success Rate</p>
                <p className="text-xl font-bold font-mono text-fg mt-1">99.994%</p>
                <p className="text-[10px] text-fg-muted font-mono mt-0.5">24h rolling window</p>
              </div>
              <div className="rounded-[var(--jobinn-radius-sm)] border border-border bg-surface p-3.5">
                <p className="text-[10px] font-mono uppercase tracking-wider text-fg-muted">Worker Fleet</p>
                <p className="text-xl font-bold font-mono text-fg mt-1">64 / 64 <span className="text-[11px] text-success font-normal">ok</span></p>
                <p className="text-[10px] text-fg-muted font-mono mt-0.5">38% thread utilization</p>
              </div>
            </div>

            {/* Split Console View: Jobs Table + Selected Job Inspector */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Jobs Table Panel */}
              <div className="lg:col-span-7 rounded-[var(--jobinn-radius-sm)] border border-border bg-surface overflow-hidden flex flex-col">
                <div className="flex items-center justify-between border-b border-border bg-surface-elevated px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    <ListTodo className="h-3.5 w-3.5 text-fg-secondary" />
                    <span className="font-semibold text-xs text-fg">Live Jobs</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs font-mono">
                    <button
                      type="button"
                      onClick={() => setSelectedQueue('all')}
                      className={cn(
                        'px-2 py-0.5 rounded-[4px] text-[11px] transition-colors',
                        selectedQueue === 'all' ? 'bg-fg text-surface font-medium' : 'text-fg-secondary hover:text-fg'
                      )}
                    >
                      All
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedQueue('critical')}
                      className={cn(
                        'px-2 py-0.5 rounded-[4px] text-[11px] transition-colors',
                        selectedQueue === 'critical' ? 'bg-fg text-surface font-medium' : 'text-fg-secondary hover:text-fg'
                      )}
                    >
                      Critical
                    </button>
                  </div>
                </div>

                <div className="divide-y divide-border overflow-x-auto flex-1">
                  {jobs.map((job) => (
                    <div
                      key={job.id}
                      onClick={() => setActiveJob(job.id)}
                      className={cn(
                        'flex items-center justify-between p-3 text-xs font-mono cursor-pointer transition-colors',
                        activeJob === job.id ? 'bg-surface-elevated border-l-2 border-l-fg' : 'hover:bg-surface-elevated'
                      )}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <StatusBadge status={job.status} />
                        <div className="truncate">
                          <p className="font-medium text-fg truncate text-xs">{job.name}</p>
                          <p className="text-[10px] text-fg-muted">{job.id} • {job.queue}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 text-right shrink-0">
                        <div className="hidden sm:block">
                          <p className="text-fg text-[11px]">{job.runtime}</p>
                          <p className="text-[10px] text-fg-muted">{job.time}</p>
                        </div>
                        <span className="text-[10px] px-1.5 py-0.5 rounded-[4px] bg-surface-elevated border border-border text-fg-muted">
                          {job.attempts}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="border-t border-border bg-surface-elevated px-4 py-2 text-[11px] font-mono text-fg-muted flex justify-between items-center">
                  <span>Showing 4 of 128 recent executions</span>
                  <Link href="/app/jobs" className="text-fg hover:underline font-medium flex items-center gap-1">
                    Full table <ArrowUpRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>

              {/* Job Inspector Panel */}
              <div className="lg:col-span-5 rounded-[var(--jobinn-radius-sm)] border border-border bg-surface overflow-hidden flex flex-col">
                <div className="flex items-center justify-between border-b border-border bg-surface-elevated px-4 py-2.5">
                  <div className="flex items-center gap-2 font-mono text-xs">
                    <span className="font-semibold text-fg">JOB INSPECTOR</span>
                    <span className="text-fg-muted">• {currentJob.id}</span>
                  </div>
                  <StatusBadge status={currentJob.status} />
                </div>

                <div className="p-4 space-y-3.5 flex-1 text-xs">
                  {/* Job Metadata */}
                  <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                    <div className="rounded-[6px] border border-border p-2 bg-surface-elevated">
                      <span className="text-fg-muted text-[10px] block">QUEUE</span>
                      <span className="font-medium text-fg text-xs">{currentJob.queue}</span>
                    </div>
                    <div className="rounded-[6px] border border-border p-2 bg-surface-elevated">
                      <span className="text-fg-muted text-[10px] block">ATTEMPTS</span>
                      <span className="font-medium text-fg text-xs">{currentJob.attempts}</span>
                    </div>
                  </div>

                  {/* Error Callout if failed */}
                  {currentJob.error && (
                    <div className="rounded-[6px] border border-danger/30 bg-danger/5 p-2.5 text-xs font-mono text-danger space-y-1">
                      <div className="font-semibold text-[11px]">EXCEPTION DETAIL</div>
                      <p className="text-[11px] leading-relaxed opacity-90">{currentJob.error}</p>
                    </div>
                  )}

                  {/* Payload Code view */}
                  <div className="space-y-1">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-fg-muted font-medium">
                      Input Payload
                    </span>
                    <div className="rounded-[6px] border border-border bg-surface-elevated p-2.5 font-mono text-[11px] text-fg overflow-x-auto">
                      <pre>{currentJob.payload}</pre>
                    </div>
                  </div>

                  {/* Execution Timeline */}
                  <div className="space-y-1.5 pt-2 border-t border-border">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-fg-muted font-medium">
                      Lifecycle Events
                    </span>
                    <div className="space-y-1 text-[11px] font-mono">
                      <div className="flex items-center justify-between text-fg-secondary">
                        <span>✓ Enqueued by client SDK</span>
                        <span className="text-fg-muted">T+0.0ms</span>
                      </div>
                      <div className="flex items-center justify-between text-fg-secondary">
                        <span>✓ Lease claimed by wrk-04</span>
                        <span className="text-fg-muted">T+1.8ms</span>
                      </div>
                      <div className="flex items-center justify-between text-fg-secondary">
                        <span>
                          {currentJob.status === 'failed' ? '✕ Attempt 3 failed (Timeout)' : '✓ Finished & acked'}
                        </span>
                        <span className="text-fg-muted">T+{currentJob.runtime}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="border-t border-border bg-surface-elevated p-3 flex justify-between items-center text-[11px] font-mono text-fg-muted">
                  <span>Strict idempotency</span>
                  <Link
                    href={`/app/jobs/${currentJob.id}`}
                    className="text-fg hover:underline font-medium flex items-center gap-1"
                  >
                    Raw traces <ArrowUpRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </BrowserFrame>
      </div>
    </section>
  );
}
