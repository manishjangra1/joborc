'use client';

import React, { useState, useEffect } from 'react';
import { AUTH_CONFIG } from '@/config/auth';
import { TelemetryCard } from './telemetry-card';
import { BrowserFrame } from '@/components/ui/browser-frame';
import { Check, Terminal, Cpu, Layers } from 'lucide-react';
import { cn } from '@/lib/utils';

export function DashboardPreview() {
  const { productShowcase } = AUTH_CONFIG;
  const [activeTab, setActiveTab] = useState<'queues' | 'workers' | 'logs'>('queues');
  const [logTicks, setLogTicks] = useState(productShowcase.recentLogs);

  // Subtle simulated live log activity
  useEffect(() => {
    const interval = setInterval(() => {
      const actions = [
        { worker: 'worker-us-east-1a', action: 'ACK job_99104 -> email.send_batch (4ms)', latency: '4.2ms' },
        { worker: 'worker-us-east-1b', action: 'Claim lease lock -> tenant_billing_cycle', latency: '1.8ms' },
        { worker: 'worker-gpu-pool-0', action: 'Vector embeddings indexed (batch=64)', latency: '28.1ms' },
        { worker: 'consensus-engine', action: 'Snapshot compacted (offset 1,490,200)', latency: '0.9ms' },
      ];
      const randomAction = actions[Math.floor(Math.random() * actions.length)];
      const now = new Date();
      const timeStr = `${now.toTimeString().split(' ')[0]}.${String(now.getMilliseconds()).padStart(3, '0')}`;

      setLogTicks((prev) => [
        {
          timestamp: timeStr,
          worker: randomAction.worker,
          action: randomAction.action,
          latency: randomAction.latency,
          status: 'success' as const,
        },
        ...prev.slice(0, 3),
      ]);
    }, 4000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="w-full space-y-8">
      {/* Browser Frame with Product Preview */}
      <div className="relative">
        {/* Floating Telemetry Metric Cards */}
        <div className="absolute -top-4 -left-4 z-20 hidden xl:block w-[150px] animate-in fade-in duration-300">
          <TelemetryCard metric={productShowcase.telemetryMetrics[0]} />
        </div>
        <div className="absolute -top-4 -right-4 z-20 hidden xl:block w-[150px] animate-in fade-in duration-300 delay-100">
          <TelemetryCard metric={productShowcase.telemetryMetrics[2]} />
        </div>
        <div className="absolute -bottom-4 right-6 z-20 hidden xl:block w-[160px] animate-in fade-in duration-300 delay-200">
          <TelemetryCard metric={productShowcase.telemetryMetrics[3]} />
        </div>

        <BrowserFrame
          url={productShowcase.browserUrl}
          badgeText="CLUSTER LIVE • 99.99%"
          className="border-border/90 shadow-[0_20px_50px_rgba(0,0,0,0.08)] bg-[#0C0D0E] text-zinc-100"
          contentClassName="p-0 bg-[#0C0D0E]"
        >
          {/* Dashboard Inside Browser */}
          <div className="p-4 sm:p-6 space-y-4 font-sans select-none">
            {/* Topbar inside dashboard */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/80 pb-3">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5 px-2 py-1 rounded-[6px] bg-zinc-800/60 border border-zinc-700/50 text-[11px] font-mono text-zinc-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>prod-primary-us-east-1</span>
                </div>
                <span className="text-[11px] font-mono text-zinc-400">
                  v2.14.0
                </span>
              </div>

              {/* Sub tabs */}
              <div className="flex items-center gap-1 bg-zinc-900 border border-zinc-800 rounded-[8px] p-0.5 text-[11px] font-mono">
                <button
                  type="button"
                  onClick={() => setActiveTab('queues')}
                  className={cn(
                    'flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] transition-colors',
                    activeTab === 'queues'
                      ? 'bg-zinc-800 text-white font-medium'
                      : 'text-zinc-400 hover:text-zinc-200'
                  )}
                >
                  <Layers className="h-3 w-3" />
                  Queues
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('workers')}
                  className={cn(
                    'flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] transition-colors',
                    activeTab === 'workers'
                      ? 'bg-zinc-800 text-white font-medium'
                      : 'text-zinc-400 hover:text-zinc-200'
                  )}
                >
                  <Cpu className="h-3 w-3" />
                  Workers
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('logs')}
                  className={cn(
                    'flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] transition-colors',
                    activeTab === 'logs'
                      ? 'bg-zinc-800 text-white font-medium'
                      : 'text-zinc-400 hover:text-zinc-200'
                  )}
                >
                  <Terminal className="h-3 w-3" />
                  Logs
                </button>
              </div>
            </div>

            {/* Main Telemetry Table / Grid Content */}
            <div className="min-h-[220px]">
              {activeTab === 'queues' && (
                <div className="space-y-2">
                  <div className="grid grid-cols-12 text-[10px] font-mono uppercase tracking-wider text-zinc-400 px-3 py-1 border-b border-zinc-800/60">
                    <span className="col-span-5">Queue Name</span>
                    <span className="col-span-2 text-right">Active</span>
                    <span className="col-span-2 text-right">Delayed</span>
                    <span className="col-span-3 text-right">Throughput</span>
                  </div>

                  {productShowcase.queues.map((q) => (
                    <div
                      key={q.name}
                      className="grid grid-cols-12 items-center text-xs font-mono px-3 py-2 rounded-[8px] bg-zinc-900/80 border border-zinc-800/80 hover:border-zinc-700 transition-colors"
                    >
                      <div className="col-span-5 flex items-center gap-2">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                        <span className="text-zinc-200 font-medium truncate">{q.name}</span>
                      </div>
                      <span className="col-span-2 text-right text-zinc-300">{q.active}</span>
                      <span className="col-span-2 text-right text-zinc-400">{q.delayed}</span>
                      <span className="col-span-3 text-right text-emerald-400 font-medium">
                        {q.rate}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'workers' && (
                <div className="grid grid-cols-2 gap-2.5">
                  {productShowcase.workers.map((w) => (
                    <div
                      key={w.id}
                      className="p-3 rounded-[8px] bg-zinc-900/80 border border-zinc-800/80 space-y-1.5 text-xs font-mono"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-zinc-200 font-medium truncate">{w.id}</span>
                        <span className="text-[10px] text-emerald-400 border border-emerald-500/30 px-1 rounded bg-emerald-500/10">
                          {w.status}
                        </span>
                      </div>
                      <div className="flex justify-between text-[11px] text-zinc-400">
                        <span>Slots: {w.concurrency}</span>
                        <span>CPU: {w.load}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'logs' && (
                <div className="space-y-1.5 font-mono text-[11px] bg-zinc-950/90 rounded-[8px] p-3 border border-zinc-800">
                  {logTicks.map((log, idx) => (
                    <div
                      key={`${log.timestamp}-${idx}`}
                      className="flex items-center justify-between text-zinc-300 py-0.5 animate-in fade-in duration-150"
                    >
                      <div className="flex items-center gap-2 truncate">
                        <span className="text-zinc-400 text-[10px]">{log.timestamp}</span>
                        <span className="text-zinc-400">[{log.worker}]</span>
                        <span className="text-zinc-200">{log.action}</span>
                      </div>
                      <span className="text-emerald-400 text-[10px] shrink-0 ml-2">
                        {log.latency}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </BrowserFrame>
      </div>

      {/* Understated Statement & 3 Feature Bullets Below Screenshot */}
      <div className="space-y-4 pt-2">
        <p className="text-lg sm:text-xl font-medium text-fg tracking-tight font-sans">
          &ldquo;{productShowcase.statement}&rdquo;
        </p>

        <div className="flex flex-wrap items-center gap-y-2 gap-x-6 text-sm text-fg-secondary font-sans">
          {productShowcase.features.map((feat) => (
            <div key={feat.title} className="flex items-center gap-2 select-none">
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-fg text-surface text-[10px] font-bold">
                <Check className="h-2.5 w-2.5 stroke-[3]" />
              </span>
              <span className="font-medium text-fg">{feat.title}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
