'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Layers,
  ListTodo,
  RefreshCw,
  Search,
  Server,
  Zap,
} from 'lucide-react';
import { BrowserFrame } from '@/components/ui/browser-frame';
import { StatusBadge } from '@/components/ui/status-badge';
import { MetricCard } from '@/components/ui/metric-card';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
    <section className="relative py-16 sm:py-24 border-b border-border/60 bg-surface-elevated/30">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-10">
        <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16 space-y-4">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-xs font-mono font-medium uppercase tracking-wider text-fg-secondary">
            <span className="h-1.5 w-1.5 rounded-full bg-brand" />
            CONSOLE EXPERIENCE
          </div>
          <h2 className="text-3xl font-semibold tracking-tight text-fg sm:text-4xl lg:text-5xl">
            Designed for deep diagnosis. Built for scale.
          </h2>
          <p className="text-base text-fg-secondary sm:text-lg">
            Inspect real-time job queues, examine execution payloads, debug stack traces, and trigger instant replays in an uncompromising ops console.
          </p>
        </div>

        {/* Browser Frame with real dashboard layout */}
        <BrowserFrame url="app.jobinn.dev/app/jobs" badgeText="PRODUCTION LIVE">
          <div className="space-y-6">
            {/* Top metrics strip inside console */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <div className="rounded-lg border border-border bg-surface p-4">
                <p className="text-xs font-mono uppercase tracking-wider text-fg-muted">Active Throughput</p>
                <p className="text-2xl font-bold font-mono text-fg mt-1">12,480 <span className="text-xs text-fg-secondary font-normal">jobs/min</span></p>
                <p className="text-xs text-success font-mono mt-1">+14.2% vs previous hour</p>
              </div>
              <div className="rounded-lg border border-border bg-surface p-4">
                <p className="text-xs font-mono uppercase tracking-wider text-fg-muted">Queue Backlog</p>
                <p className="text-2xl font-bold font-mono text-fg mt-1">28 <span className="text-xs text-fg-secondary font-normal">in flight</span></p>
                <p className="text-xs text-success font-mono mt-1">0 delayed queues</p>
              </div>
              <div className="rounded-lg border border-border bg-surface p-4">
                <p className="text-xs font-mono uppercase tracking-wider text-fg-muted">Success Rate</p>
                <p className="text-2xl font-bold font-mono text-fg mt-1">99.994%</p>
                <p className="text-xs text-fg-secondary font-mono mt-1">Rolling 24h window</p>
              </div>
              <div className="rounded-lg border border-border bg-surface p-4">
                <p className="text-xs font-mono uppercase tracking-wider text-fg-muted">Worker Fleet</p>
                <p className="text-2xl font-bold font-mono text-fg mt-1">64 / 64 <span className="text-xs text-success font-normal">healthy</span></p>
                <p className="text-xs text-fg-secondary font-mono mt-1">Avg 38% concurrency</p>
              </div>
            </div>

            {/* Split Console View: Jobs Table + Selected Job Inspector */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Jobs Table Panel */}
              <div className="lg:col-span-7 rounded-xl border border-border bg-surface overflow-hidden shadow-sm flex flex-col">
                <div className="flex items-center justify-between border-b border-border bg-surface-elevated px-4 py-3">
                  <div className="flex items-center gap-2">
                    <ListTodo className="h-4 w-4 text-fg" />
                    <span className="font-semibold text-sm text-fg">Live Jobs</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-fg-muted">Filter:</span>
                    <button
                      type="button"
                      onClick={() => setSelectedQueue('all')}
                      className={cn(
                        'px-2 py-0.5 rounded text-xs font-mono transition-colors',
                        selectedQueue === 'all' ? 'bg-fg text-surface font-semibold' : 'text-fg-secondary hover:text-fg'
                      )}
                    >
                      All
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedQueue('critical')}
                      className={cn(
                        'px-2 py-0.5 rounded text-xs font-mono transition-colors',
                        selectedQueue === 'critical' ? 'bg-fg text-surface font-semibold' : 'text-fg-secondary hover:text-fg'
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
                        'flex items-center justify-between p-3.5 text-xs font-mono cursor-pointer transition-colors',
                        activeJob === job.id ? 'bg-brand/10 border-l-4 border-l-brand' : 'hover:bg-surface-elevated'
                      )}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <StatusBadge status={job.status} />
                        <div className="truncate">
                          <p className="font-semibold text-fg truncate">{job.name}</p>
                          <p className="text-[11px] text-fg-muted">{job.id} • {job.queue}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 text-right shrink-0">
                        <div className="hidden sm:block">
                          <p className="text-fg">{job.runtime}</p>
                          <p className="text-[10px] text-fg-muted">{job.time}</p>
                        </div>
                        <span className="text-[11px] px-2 py-0.5 rounded bg-surface-elevated border border-border text-fg-secondary">
                          {job.attempts}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="border-t border-border bg-surface-elevated px-4 py-2 text-[11px] font-mono text-fg-muted flex justify-between items-center">
                  <span>Showing 4 of 128 recent executions</span>
                  <Link href="/app/jobs" className="text-fg hover:underline font-semibold flex items-center gap-1">
                    Full table view <ArrowUpRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>

              {/* Job Inspector Panel */}
              <div className="lg:col-span-5 rounded-xl border border-border bg-surface overflow-hidden shadow-sm flex flex-col">
                <div className="flex items-center justify-between border-b border-border bg-surface-elevated px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-fg">JOB INSPECTOR</span>
                    <span className="font-mono text-[11px] text-fg-muted">{currentJob.id}</span>
                  </div>
                  <StatusBadge status={currentJob.status} />
                </div>

                <div className="p-4 space-y-4 flex-1 text-xs">
                  {/* Job Metadata */}
                  <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                    <div className="rounded border border-border p-2 bg-surface-elevated">
                      <span className="text-fg-muted text-[10px] block">QUEUE</span>
                      <span className="font-semibold text-fg">{currentJob.queue}</span>
                    </div>
                    <div className="rounded border border-border p-2 bg-surface-elevated">
                      <span className="text-fg-muted text-[10px] block">ATTEMPTS</span>
                      <span className="font-semibold text-fg">{currentJob.attempts}</span>
                    </div>
                  </div>

                  {/* Error Callout if failed */}
                  {currentJob.error && (
                    <div className="rounded-lg border border-danger/40 bg-danger/10 p-3 text-xs font-mono text-danger space-y-1">
                      <div className="font-semibold flex items-center gap-1.5">
                        <span>LIFECYCLE EXCEPTION</span>
                      </div>
                      <p className="text-[11px] leading-relaxed">{currentJob.error}</p>
                    </div>
                  )}

                  {/* Payload Code view */}
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-mono font-semibold text-fg-secondary uppercase tracking-wider">
                      Input Payload
                    </span>
                    <div className="rounded-lg border border-border bg-[#111111] p-3 font-mono text-[11px] text-[#E5E7EB] overflow-x-auto">
                      <pre>{currentJob.payload}</pre>
                    </div>
                  </div>

                  {/* Execution Timeline */}
                  <div className="space-y-2 pt-2 border-t border-border">
                    <span className="text-[11px] font-mono font-semibold text-fg-secondary uppercase tracking-wider">
                      Lifecycle Events
                    </span>
                    <div className="space-y-1.5 text-[11px] font-mono">
                      <div className="flex items-center justify-between text-fg-secondary">
                        <span className="flex items-center gap-1.5">
                          <span className="h-1.5 w-1.5 rounded-full bg-success" />
                          Enqueued by client SDK
                        </span>
                        <span className="text-fg-muted">T+0.0ms</span>
                      </div>
                      <div className="flex items-center justify-between text-fg-secondary">
                        <span className="flex items-center gap-1.5">
                          <span className="h-1.5 w-1.5 rounded-full bg-success" />
                          Lease claimed by wrk-east-04
                        </span>
                        <span className="text-fg-muted">T+1.8ms</span>
                      </div>
                      <div className="flex items-center justify-between text-fg-secondary">
                        <span className="flex items-center gap-1.5">
                          <span className={cn('h-1.5 w-1.5 rounded-full', currentJob.status === 'failed' ? 'bg-danger' : 'bg-success')} />
                          {currentJob.status === 'failed' ? 'Attempt 3 failed (Timeout)' : 'Execution finished & acked'}
                        </span>
                        <span className="text-fg-muted">T+{currentJob.runtime}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="border-t border-border bg-surface-elevated p-3 flex justify-between items-center">
                  <span className="text-[11px] font-mono text-fg-muted">Strict idempotency verified</span>
                  <Link
                    href={`/app/jobs/${currentJob.id}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-fg hover:underline"
                  >
                    Open detailed log trace <ArrowUpRight className="h-3 w-3" />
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
