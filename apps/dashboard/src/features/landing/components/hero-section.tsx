'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Clock,
  Layers,
  ListTodo,
  Play,
  RotateCcw,
  Server,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import { LANDING_CONFIG } from '@/config/landing';
import { buttonVariants } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { StatusBadge } from '@/components/ui/status-badge';
import { cn } from '@/lib/utils';

export function HeroSection() {
  const [activeTab, setActiveTab] = useState<'live-queue' | 'worker-pool' | 'telemetry'>('live-queue');
  const [replayedJobs, setReplayedJobs] = useState<Record<string, boolean>>({});

  const handleReplay = (id: string) => {
    setReplayedJobs((prev) => ({ ...prev, [id]: true }));
    setTimeout(() => {
      setReplayedJobs((prev) => ({ ...prev, [id]: false }));
    }, 2500);
  };

  return (
    <section className="relative overflow-hidden pt-8 pb-16 sm:pt-14 sm:pb-24 border-b border-border/60">
      {/* Subtle technical background grid */}
      <div
        className="absolute inset-0 -z-10 opacity-[0.03] dark:opacity-[0.07] pointer-events-none"
        style={{
          backgroundImage:
            'linear-gradient(var(--jobinn-color-fg) 1px, transparent 1px), linear-gradient(90deg, var(--jobinn-color-fg) 1px, transparent 1px)',
          backgroundSize: '32px 32px',
        }}
      />
      {/* Ambient subtle lime glow */}
      <div
        className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 -z-10 h-[380px] w-[600px] opacity-[0.12] blur-[120px] rounded-full pointer-events-none"
        style={{ background: 'var(--jobinn-color-brand)' }}
      />

      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-10">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-8 items-center">
          {/* LEFT COLUMN: Technical Copy & CTAs */}
          <div className="lg:col-span-6 space-y-6 text-left">
            {/* Eyebrow badge */}
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-xs font-mono font-semibold uppercase tracking-wider text-fg shadow-sm">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-brand" />
              </span>
              <span>{LANDING_CONFIG.brand.badge}</span>
            </div>

            {/* Main Headline */}
            <h1 className="font-sans text-4xl font-extrabold tracking-tight text-fg sm:text-5xl lg:text-6xl leading-[1.08]">
              The Operating System for{' '}
              <span className="relative inline-block">
                <span className="relative z-10 text-fg">Asynchronous Work.</span>
                <span
                  className="absolute bottom-1.5 left-0 right-0 h-3 -z-0 rounded opacity-60"
                  style={{ backgroundColor: 'var(--jobinn-color-brand)' }}
                />
              </span>
            </h1>

            {/* Subheading */}
            <p className="max-w-xl text-base text-fg-secondary sm:text-lg leading-relaxed">
              {LANDING_CONFIG.hero.subheading}
            </p>

            {/* CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href={LANDING_CONFIG.hero.primaryCta.href}
                className={cn(
                  buttonVariants({ variant: 'accent', size: 'lg' }),
                  'font-semibold shadow-sm text-base h-12 px-6'
                )}
              >
                <span>{LANDING_CONFIG.hero.primaryCta.label}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href={LANDING_CONFIG.hero.secondaryCta.href}
                className={cn(
                  buttonVariants({ variant: 'secondary', size: 'lg' }),
                  'h-12 px-5 text-sm font-medium'
                )}
              >
                <Play className="h-4 w-4 text-fg-secondary" />
                <span>{LANDING_CONFIG.hero.secondaryCta.label}</span>
              </Link>
            </div>

            {/* Developer SDK Badges */}
            <div className="pt-4 border-t border-border/70 space-y-2.5">
              <p className="text-xs font-mono uppercase tracking-wider text-fg-muted font-medium">
                Official Zero-Dependency SDKs:
              </p>
              <div className="flex flex-wrap gap-2">
                {LANDING_CONFIG.hero.sdkBadges.map((sdk) => (
                  <div
                    key={sdk.name}
                    className="flex items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 py-1 text-xs font-mono text-fg shadow-sm hover:border-fg-muted transition-colors cursor-default"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-brand" />
                    <span className="font-semibold">{sdk.name}</span>
                    <span className="text-[10px] text-fg-muted">{sdk.version}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Interactive Real Dashboard UI */}
          <div className="lg:col-span-6">
            <div className="relative rounded-xl border border-border bg-surface shadow-2xl overflow-hidden">
              {/* Top Window Bar */}
              <div className="flex h-11 items-center justify-between border-b border-border bg-surface-elevated px-4">
                <div className="flex items-center gap-2">
                  <div className="h-3 w-3 rounded-full bg-[#EF4444]/80 border border-[#EF4444]" />
                  <div className="h-3 w-3 rounded-full bg-[#F59E0B]/80 border border-[#F59E0B]" />
                  <div className="h-3 w-3 rounded-full bg-[#22C55E]/80 border border-[#22C55E]" />
                  <span className="ml-2 font-mono text-xs text-fg-muted">production-cluster-us-east</span>
                </div>

                <div className="flex items-center gap-1 bg-surface rounded-lg p-0.5 border border-border text-[11px] font-medium">
                  <button
                    type="button"
                    onClick={() => setActiveTab('live-queue')}
                    className={cn(
                      'px-2.5 py-1 rounded transition-colors',
                      activeTab === 'live-queue' ? 'bg-fg text-surface font-semibold' : 'text-fg-secondary hover:text-fg'
                    )}
                  >
                    Live Queues
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('worker-pool')}
                    className={cn(
                      'px-2.5 py-1 rounded transition-colors',
                      activeTab === 'worker-pool' ? 'bg-fg text-surface font-semibold' : 'text-fg-secondary hover:text-fg'
                    )}
                  >
                    Workers (12)
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('telemetry')}
                    className={cn(
                      'px-2.5 py-1 rounded transition-colors',
                      activeTab === 'telemetry' ? 'bg-fg text-surface font-semibold' : 'text-fg-secondary hover:text-fg'
                    )}
                  >
                    Telemetry
                  </button>
                </div>
              </div>

              {/* Panel Content */}
              <div className="p-4 sm:p-5 space-y-4 bg-bg/40">
                {/* Metrics ribbon */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-lg border border-border bg-surface p-3 shadow-sm">
                    <div className="flex items-center justify-between text-xs text-fg-muted font-mono">
                      <span>Throughput</span>
                      <Activity className="h-3.5 w-3.5 text-brand" />
                    </div>
                    <div className="mt-1 flex items-baseline gap-1.5">
                      <span className="text-xl font-bold font-mono text-fg">4,280</span>
                      <span className="text-[11px] text-fg-secondary font-mono">/ min</span>
                    </div>
                  </div>
                  <div className="rounded-lg border border-border bg-surface p-3 shadow-sm">
                    <div className="flex items-center justify-between text-xs text-fg-muted font-mono">
                      <span>Backlog</span>
                      <Layers className="h-3.5 w-3.5 text-fg-secondary" />
                    </div>
                    <div className="mt-1 flex items-baseline gap-1.5">
                      <span className="text-xl font-bold font-mono text-fg">14</span>
                      <span className="text-[11px] text-success font-mono">optimal</span>
                    </div>
                  </div>
                  <div className="rounded-lg border border-border bg-surface p-3 shadow-sm">
                    <div className="flex items-center justify-between text-xs text-fg-muted font-mono">
                      <span>P99 Latency</span>
                      <Clock className="h-3.5 w-3.5 text-success" />
                    </div>
                    <div className="mt-1 flex items-baseline gap-1.5">
                      <span className="text-xl font-bold font-mono text-fg">3.8ms</span>
                      <span className="text-[11px] text-success font-mono">live</span>
                    </div>
                  </div>
                </div>

                {/* Main Dynamic View */}
                {activeTab === 'live-queue' && (
                  <div className="rounded-lg border border-border bg-surface overflow-hidden shadow-sm">
                    <div className="flex items-center justify-between border-b border-border bg-surface-elevated px-3 py-2 text-xs font-mono font-medium text-fg-secondary">
                      <span>RECENT EXECUTIONS</span>
                      <span className="flex items-center gap-1 text-[11px] text-success">
                        <span className="h-1.5 w-1.5 rounded-full bg-success animate-pulse" />
                        SSE ACTIVE
                      </span>
                    </div>

                    <div className="divide-y divide-border/60 text-xs">
                      {[
                        {
                          id: 'job_99a81',
                          name: 'ai.generateEmbeddings',
                          queue: 'ai-high',
                          status: 'running' as const,
                          latency: '420ms',
                          worker: 'wrk-gpu-04',
                        },
                        {
                          id: 'job_99a82',
                          name: 'stripe.settleInvoice',
                          queue: 'payments',
                          status: 'completed' as const,
                          latency: '110ms',
                          worker: 'wrk-core-01',
                        },
                        {
                          id: 'job_99a83',
                          name: 'webhook.dispatchPayload',
                          queue: 'webhooks',
                          status: 'failed' as const,
                          latency: '2400ms',
                          worker: 'wrk-edge-09',
                        },
                        {
                          id: 'job_99a84',
                          name: 'export.generatePdfReport',
                          queue: 'reports',
                          status: 'completed' as const,
                          latency: '1420ms',
                          worker: 'wrk-core-02',
                        },
                      ].map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between p-2.5 hover:bg-surface-elevated transition-colors"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <StatusBadge status={item.status} />
                            <div className="truncate">
                              <span className="font-mono font-medium text-fg block truncate">
                                {item.name}
                              </span>
                              <span className="text-[11px] font-mono text-fg-muted">
                                {item.id} • queue:{item.queue}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-3 shrink-0">
                            <span className="font-mono text-xs text-fg-secondary hidden sm:inline">
                              {item.latency}
                            </span>
                            {item.status === 'failed' ? (
                              <button
                                type="button"
                                onClick={() => handleReplay(item.id)}
                                className={cn(
                                  'flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium font-mono border transition-all',
                                  replayedJobs[item.id]
                                    ? 'bg-success text-white border-success'
                                    : 'bg-surface text-fg border-border hover:bg-surface-elevated'
                                )}
                              >
                                <RotateCcw className={cn('h-3 w-3', replayedJobs[item.id] && 'animate-spin')} />
                                <span>{replayedJobs[item.id] ? 'Replaying...' : 'Replay'}</span>
                              </button>
                            ) : (
                              <span className="text-[11px] font-mono text-fg-muted">{item.worker}</span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeTab === 'worker-pool' && (
                  <div className="rounded-lg border border-border bg-surface p-4 space-y-3">
                    <div className="flex items-center justify-between text-xs font-mono font-medium text-fg-secondary">
                      <span>CONNECTED WORKER FLEET (12 ONLINE)</span>
                      <span className="text-success text-[11px]">ALL HEALTHY</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                      {[
                        { id: 'worker-us-east-1a', concurrency: '32/32', cpu: '48%', mem: '1.2GB' },
                        { id: 'worker-us-east-1b', concurrency: '28/32', cpu: '41%', mem: '1.1GB' },
                        { id: 'worker-eu-west-1a', concurrency: '16/32', cpu: '22%', mem: '0.9GB' },
                        { id: 'worker-gpu-pool-01', concurrency: '8/8', cpu: '89%', mem: '6.4GB' },
                      ].map((w) => (
                        <div key={w.id} className="rounded border border-border p-2 bg-surface-elevated">
                          <div className="flex items-center justify-between text-fg font-medium">
                            <span className="truncate">{w.id}</span>
                            <span className="h-2 w-2 rounded-full bg-success" />
                          </div>
                          <div className="mt-1 flex justify-between text-[11px] text-fg-muted">
                            <span>Slots: {w.concurrency}</span>
                            <span>CPU: {w.cpu}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeTab === 'telemetry' && (
                  <div className="rounded-lg border border-border bg-surface p-4 space-y-3">
                    <div className="flex items-center justify-between text-xs font-mono text-fg-secondary">
                      <span>HISTORICAL ERROR BUDGET</span>
                      <span className="text-success font-semibold">99.992% SLA</span>
                    </div>
                    {/* Simulated histogram */}
                    <div className="flex items-end gap-1.5 h-20 pt-2">
                      {[35, 45, 60, 50, 75, 80, 65, 90, 85, 95, 100, 92, 88, 96, 100, 94, 98].map((h, i) => (
                        <div
                          key={i}
                          className="flex-1 rounded-t bg-brand/80 hover:bg-brand transition-all cursor-pointer"
                          style={{ height: `${h}%` }}
                          title={`Hour ${i}: ${h * 42} jobs`}
                        />
                      ))}
                    </div>
                    <div className="flex justify-between text-[10px] font-mono text-fg-muted">
                      <span>24h ago</span>
                      <span>12h ago</span>
                      <span>Just now (Realtime)</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Bottom Quick Status Bar */}
              <div className="flex items-center justify-between border-t border-border bg-surface px-4 py-2 text-[11px] font-mono text-fg-secondary">
                <div className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-success" />
                  <span>State machine in consensus • 0 partition lag</span>
                </div>
                <Link href="/app" className="text-fg hover:underline font-medium flex items-center gap-1">
                  Open full console <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
