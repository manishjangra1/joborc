'use client';

import React, { useState, useEffect } from 'react';
import { Activity, Clock, Layers, RotateCcw, Terminal, Cpu } from 'lucide-react';
import { StatusBadge } from '@/components/ui/status-badge';
import { cn } from '@/lib/utils';

export function DashboardPreview() {
  const [activeTab, setActiveTab] = useState<'queues' | 'workers' | 'logs'>('queues');
  const [throughput, setThroughput] = useState(4820);
  const [replayedJobs, setReplayedJobs] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const interval = setInterval(() => {
      const delta = Math.floor(Math.random() * 21) - 10;
      setThroughput((prev) => prev + delta);
    }, 2800);
    return () => clearInterval(interval);
  }, []);

  const handleReplay = (id: string) => {
    setReplayedJobs((prev) => ({ ...prev, [id]: true }));
    setTimeout(() => {
      setReplayedJobs((prev) => ({ ...prev, [id]: false }));
    }, 1800);
  };

  return (
    <div className="w-full h-full flex flex-col justify-between py-2 select-none">
      {/* Top Console Bar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-mono text-fg-muted">
          <span className="h-2 w-2 rounded-full bg-success animate-pulse" />
          <span className="font-semibold uppercase tracking-wider text-fg">
            Jobinn Platform Console
          </span>
        </div>
        <div className="text-[11px] font-mono text-fg-muted">
          us-east-1 • 99.99% Uptime
        </div>
      </div>

      {/* Real Infrastructure Dashboard Window */}
      <div className="my-auto w-full max-w-[620px] mx-auto rounded-xl border border-border bg-surface shadow-[0_16px_40px_rgba(0,0,0,0.06)] overflow-hidden">
        {/* Window Chrome */}
        <div className="flex h-9 items-center justify-between border-b border-border bg-surface-elevated/80 px-3.5">
          <div className="flex items-center gap-1.5">
            <div className="h-2.5 w-2.5 rounded-full bg-border-strong" />
            <div className="h-2.5 w-2.5 rounded-full bg-border-strong" />
            <div className="h-2.5 w-2.5 rounded-full bg-border-strong" />
            <span className="ml-2 font-mono text-[10px] text-fg-muted">
              prod-cluster-01
            </span>
          </div>

          <div className="flex items-center bg-surface rounded-[6px] p-0.5 border border-border text-[10px] font-mono">
            <button
              type="button"
              onClick={() => setActiveTab('queues')}
              className={cn(
                'flex items-center gap-1 px-2 py-0.5 rounded-[4px] transition-colors',
                activeTab === 'queues'
                  ? 'bg-fg text-surface font-medium'
                  : 'text-fg-secondary hover:text-fg'
              )}
            >
              <Layers className="h-2.5 w-2.5" />
              Queues
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('workers')}
              className={cn(
                'flex items-center gap-1 px-2 py-0.5 rounded-[4px] transition-colors',
                activeTab === 'workers'
                  ? 'bg-fg text-surface font-medium'
                  : 'text-fg-secondary hover:text-fg'
              )}
            >
              <Cpu className="h-2.5 w-2.5" />
              Workers
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('logs')}
              className={cn(
                'flex items-center gap-1 px-2 py-0.5 rounded-[4px] transition-colors',
                activeTab === 'logs'
                  ? 'bg-fg text-surface font-medium'
                  : 'text-fg-secondary hover:text-fg'
              )}
            >
              <Terminal className="h-2.5 w-2.5" />
              Logs
            </button>
          </div>
        </div>

        {/* Panel Content */}
        <div className="p-3.5 space-y-3 bg-bg/40 font-sans">
          {/* Metrics ribbon */}
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-lg border border-border bg-surface p-2.5">
              <div className="flex items-center justify-between text-[10px] text-fg-muted font-mono uppercase tracking-wider">
                <span>Throughput</span>
                <Activity className="h-3 w-3 text-fg-muted" />
              </div>
              <div className="mt-0.5 flex items-baseline gap-1">
                <span className="text-base font-bold font-mono text-fg">
                  {throughput.toLocaleString()}
                </span>
                <span className="text-[10px] text-fg-muted font-mono">/s</span>
              </div>
            </div>

            <div className="rounded-lg border border-border bg-surface p-2.5">
              <div className="flex items-center justify-between text-[10px] text-fg-muted font-mono uppercase tracking-wider">
                <span>Backlog</span>
                <Layers className="h-3 w-3 text-fg-muted" />
              </div>
              <div className="mt-0.5 flex items-baseline gap-1">
                <span className="text-base font-bold font-mono text-fg">14</span>
                <span className="text-[10px] text-success font-mono font-medium">optimal</span>
              </div>
            </div>

            <div className="rounded-lg border border-border bg-surface p-2.5">
              <div className="flex items-center justify-between text-[10px] text-fg-muted font-mono uppercase tracking-wider">
                <span>P99 Latency</span>
                <Clock className="h-3 w-3 text-fg-muted" />
              </div>
              <div className="mt-0.5 flex items-baseline gap-1">
                <span className="text-base font-bold font-mono text-fg">3.8ms</span>
                <span className="text-[10px] text-success font-mono font-medium">live</span>
              </div>
            </div>
          </div>

          {/* Tab Views */}
          {activeTab === 'queues' && (
            <div className="rounded-lg border border-border bg-surface overflow-hidden">
              <div className="flex items-center justify-between border-b border-border bg-surface-elevated/60 px-3 py-1 text-[10px] font-mono text-fg-muted">
                <span>ACTIVE EXECUTIONS</span>
                <span className="text-success">✓ STREAM CONNECTED</span>
              </div>

              <div className="divide-y divide-border text-xs">
                {[
                  {
                    id: 'job_88a91',
                    name: 'ai.generateEmbeddings',
                    queue: 'ai-high',
                    status: 'running' as const,
                    latency: '340ms',
                    worker: 'wrk-04',
                  },
                  {
                    id: 'job_88a92',
                    name: 'stripe.settleInvoice',
                    queue: 'payments',
                    status: 'completed' as const,
                    latency: '110ms',
                    worker: 'wrk-01',
                  },
                  {
                    id: 'job_88a93',
                    name: 'webhook.dispatchPayload',
                    queue: 'webhooks',
                    status: 'failed' as const,
                    latency: '2400ms',
                    worker: 'wrk-09',
                  },
                  {
                    id: 'job_88a94',
                    name: 'export.generatePdfReport',
                    queue: 'reports',
                    status: 'completed' as const,
                    latency: '1420ms',
                    worker: 'wrk-02',
                  },
                ].map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-2 hover:bg-surface-elevated/40 transition-colors"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <StatusBadge status={item.status} />
                      <div className="truncate">
                        <span className="font-mono text-[11px] font-medium text-fg block truncate">
                          {item.name}
                        </span>
                        <span className="text-[9px] font-mono text-fg-muted">
                          {item.id} • {item.queue}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono text-[10px] text-fg-secondary">
                        {item.latency}
                      </span>
                      {item.status === 'failed' ? (
                        <button
                          type="button"
                          onClick={() => handleReplay(item.id)}
                          className={cn(
                            'flex items-center gap-1 rounded-[4px] px-1.5 py-0.5 text-[9px] font-mono border transition-all cursor-pointer',
                            replayedJobs[item.id]
                              ? 'bg-fg text-surface border-fg'
                              : 'bg-surface text-fg border-border hover:bg-surface-elevated'
                          )}
                        >
                          <RotateCcw className={cn('h-2.5 w-2.5', replayedJobs[item.id] && 'animate-spin')} />
                          <span>{replayedJobs[item.id] ? 'Replaying...' : 'Replay'}</span>
                        </button>
                      ) : (
                        <span className="text-[9px] font-mono text-fg-muted">{item.worker}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'workers' && (
            <div className="rounded-lg border border-border bg-surface p-3 space-y-2">
              <div className="flex items-center justify-between text-[10px] font-mono text-fg-muted">
                <span>CONNECTED FLEET (12 NODES)</span>
                <span className="text-success text-[9px]">✓ HEALTHY</span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                {[
                  { id: 'worker-us-east-1a', concurrency: '32/32', cpu: '48%' },
                  { id: 'worker-us-east-1b', concurrency: '28/32', cpu: '41%' },
                  { id: 'worker-eu-west-1a', concurrency: '16/32', cpu: '22%' },
                  { id: 'worker-gpu-pool-01', concurrency: '8/8', cpu: '89%' },
                ].map((w) => (
                  <div key={w.id} className="rounded-md border border-border p-2 bg-surface-elevated/40">
                    <div className="flex items-center justify-between text-fg text-[11px] font-medium">
                      <span className="truncate">{w.id}</span>
                      <span className="text-[9px] text-success">✓</span>
                    </div>
                    <div className="mt-0.5 flex justify-between text-[9px] text-fg-muted">
                      <span>Slots: {w.concurrency}</span>
                      <span>CPU: {w.cpu}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'logs' && (
            <div className="rounded-lg border border-border bg-surface-elevated/80 p-2.5 font-mono text-[10px] space-y-1 text-fg-secondary">
              <div className="flex justify-between text-fg-muted border-b border-border pb-1">
                <span>LIVE LOG STREAM</span>
                <span className="text-[9px]">4.2ms poll</span>
              </div>
              <div className="text-[9px] space-y-0.5 pt-0.5">
                <p className="truncate text-fg">14:28:02.190 [wrk-04] ACK job_88a91 -&gt; embeddings (340ms)</p>
                <p className="truncate text-fg-secondary">14:28:02.245 [consensus] Raft commit verified (3/3)</p>
                <p className="truncate text-fg-secondary">14:28:02.390 [wrk-01] Settle stripe invoice sync (110ms)</p>
                <p className="truncate text-danger">14:28:02.482 [wrk-09] HTTP 504 endpoint timeout (DLQ)</p>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Quick Status Bar */}
        <div className="flex items-center justify-between border-t border-border bg-surface-elevated/60 px-3.5 py-1.5 text-[10px] font-mono text-fg-secondary">
          <div className="flex items-center gap-1.5 text-fg-muted">
            <span className="text-success font-bold">✓</span>
            <span>Raft consensus synchronized • 0 lag</span>
          </div>
          <span className="text-fg-muted">Active Node: us-east-1</span>
        </div>
      </div>

      {/* Understated Statement & Feature Badges */}
      <div className="space-y-1.5 pt-1">
        <p className="text-base font-medium text-fg tracking-tight font-sans">
          &ldquo;The operating system for asynchronous work.&rdquo;
        </p>

        <div className="flex flex-wrap items-center gap-y-1 gap-x-4 text-xs font-mono text-fg-secondary">
          <span>✓ Durable queues</span>
          <span>✓ Visual workflows</span>
          <span>✓ Enterprise reliability</span>
        </div>
      </div>
    </div>
  );
}
