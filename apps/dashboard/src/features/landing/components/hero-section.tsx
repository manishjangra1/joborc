'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  Clock,
  Layers,
  Play,
  RotateCcw,
  Terminal,
} from 'lucide-react';
import { LANDING_CONFIG } from '@/config/landing';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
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
    }, 2000);
  };

  return (
    <section className="relative overflow-hidden pt-12 pb-20 sm:pt-20 sm:pb-28 border-b border-border/60 bg-bg">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-10">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-12 items-center">
          {/* LEFT COLUMN: Technical Copy & CTAs */}
          <div className="lg:col-span-6 space-y-6 text-left">
            <div className="inline-flex items-center gap-2">
              <span className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-fg-muted">
                [ SYSTEM v1.0 ] // ASYNCHRONOUS ENGINE
              </span>
            </div>

            {/* Main Headline */}
            <h1 className="font-sans text-4xl font-bold tracking-[-0.03em] sm:tracking-[-0.04em] text-fg sm:text-5xl lg:text-[3.5rem] leading-[1.08]">
              The Operating System for{' '}
              <span className="text-fg">Asynchronous Work.</span>
            </h1>

            {/* Subheading */}
            <p className="max-w-xl text-sm sm:text-base text-fg-secondary leading-relaxed font-normal">
              {LANDING_CONFIG.hero.subheading}
            </p>

            {/* CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href={LANDING_CONFIG.hero.primaryCta.href}
                className={cn(
                  buttonVariants({ variant: 'primary', size: 'lg' }),
                  'font-mono text-xs font-semibold h-11 px-5'
                )}
              >
                <span>Start building free</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href={LANDING_CONFIG.hero.secondaryCta.href}
                className={cn(
                  buttonVariants({ variant: 'secondary', size: 'lg' }),
                  'h-11 px-4 text-xs font-mono font-medium'
                )}
              >
                <Terminal className="h-3.5 w-3.5 text-fg-secondary" />
                <span>Live console demo</span>
              </Link>
            </div>

            {/* Developer SDK Badges */}
            <div className="pt-6 border-t border-border/60 space-y-2.5">
              <p className="text-[11px] font-mono uppercase tracking-wider text-fg-muted">
                Official SDKs:
              </p>
              <div className="flex flex-wrap gap-2">
                {LANDING_CONFIG.hero.sdkBadges.map((sdk) => (
                  <Badge
                    key={sdk.name}
                    variant="default"
                    className="px-2.5 py-1 text-xs font-mono text-fg bg-surface hover:border-border-strong transition-colors"
                  >
                    <span className="font-medium">{sdk.name}</span>
                    <span className="text-[10px] text-fg-muted">{sdk.version}</span>
                  </Badge>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Interactive Real Dashboard UI */}
          <div className="lg:col-span-6">
            <Card variant="inverted" className="overflow-hidden">
              {/* Top Window Bar */}
              <div className="flex h-10 items-center justify-between border-b border-border/30 bg-surface-elevated/40 px-4">
                <div className="flex items-center gap-1.5">
                  <div className="h-2.5 w-2.5 rounded-full bg-border-strong" />
                  <div className="h-2.5 w-2.5 rounded-full bg-border-strong" />
                  <div className="h-2.5 w-2.5 rounded-full bg-border-strong" />
                  <span className="ml-2 font-mono text-[11px] text-fg-muted">prod-east-cluster</span>
                </div>

                <div className="flex items-center bg-surface rounded-[6px] p-0.5 border border-border text-[11px] font-mono">
                  <button
                    type="button"
                    onClick={() => setActiveTab('live-queue')}
                    className={cn(
                      'px-2 py-0.5 rounded-[4px] transition-colors',
                      activeTab === 'live-queue' ? 'bg-fg text-surface font-medium' : 'text-fg-secondary hover:text-fg'
                    )}
                  >
                    Queues
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('worker-pool')}
                    className={cn(
                      'px-2 py-0.5 rounded-[4px] transition-colors',
                      activeTab === 'worker-pool' ? 'bg-fg text-surface font-medium' : 'text-fg-secondary hover:text-fg'
                    )}
                  >
                    Workers
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('telemetry')}
                    className={cn(
                      'px-2 py-0.5 rounded-[4px] transition-colors',
                      activeTab === 'telemetry' ? 'bg-fg text-surface font-medium' : 'text-fg-secondary hover:text-fg'
                    )}
                  >
                    Telemetry
                  </button>
                </div>
              </div>

              {/* Panel Content */}
              <div className="p-4 space-y-3.5 bg-bg">
                {/* Metrics ribbon */}
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="rounded-[var(--jobinn-radius-sm)] border border-border bg-surface p-3">
                    <div className="flex items-center justify-between text-[10px] text-fg-muted font-mono uppercase tracking-wider">
                      <span>Throughput</span>
                      <Activity className="h-3 w-3 text-fg-muted" />
                    </div>
                    <div className="mt-1 flex items-baseline gap-1">
                      <span className="text-lg font-bold font-mono text-fg">4,280</span>
                      <span className="text-[10px] text-fg-muted font-mono">/m</span>
                    </div>
                  </div>
                  <div className="rounded-[var(--jobinn-radius-sm)] border border-border bg-surface p-3">
                    <div className="flex items-center justify-between text-[10px] text-fg-muted font-mono uppercase tracking-wider">
                      <span>Backlog</span>
                      <Layers className="h-3 w-3 text-fg-muted" />
                    </div>
                    <div className="mt-1 flex items-baseline gap-1">
                      <span className="text-lg font-bold font-mono text-fg">14</span>
                      <span className="text-[10px] text-success font-mono">optimal</span>
                    </div>
                  </div>
                  <div className="rounded-[var(--jobinn-radius-sm)] border border-border bg-surface p-3">
                    <div className="flex items-center justify-between text-[10px] text-fg-muted font-mono uppercase tracking-wider">
                      <span>P99 Latency</span>
                      <Clock className="h-3 w-3 text-fg-muted" />
                    </div>
                    <div className="mt-1 flex items-baseline gap-1">
                      <span className="text-lg font-bold font-mono text-fg">3.8ms</span>
                      <span className="text-[10px] text-success font-mono">live</span>
                    </div>
                  </div>
                </div>

                {/* Main Dynamic View */}
                {activeTab === 'live-queue' && (
                  <div className="rounded-[var(--jobinn-radius-sm)] border border-border bg-surface overflow-hidden">
                    <div className="flex items-center justify-between border-b border-border bg-surface-elevated px-3 py-1.5 text-[11px] font-mono text-fg-muted">
                      <span>ACTIVE EXECUTIONS</span>
                      <span className="text-success text-[10px]">✓ STREAM CONNECTED</span>
                    </div>

                    <div className="divide-y divide-border text-xs">
                      {[
                        {
                          id: 'job_99a81',
                          name: 'ai.generateEmbeddings',
                          queue: 'ai-high',
                          status: 'running' as const,
                          latency: '420ms',
                          worker: 'wrk-04',
                        },
                        {
                          id: 'job_99a82',
                          name: 'stripe.settleInvoice',
                          queue: 'payments',
                          status: 'completed' as const,
                          latency: '110ms',
                          worker: 'wrk-01',
                        },
                        {
                          id: 'job_99a83',
                          name: 'webhook.dispatchPayload',
                          queue: 'webhooks',
                          status: 'failed' as const,
                          latency: '2400ms',
                          worker: 'wrk-09',
                        },
                        {
                          id: 'job_99a84',
                          name: 'export.generatePdfReport',
                          queue: 'reports',
                          status: 'completed' as const,
                          latency: '1420ms',
                          worker: 'wrk-02',
                        },
                      ].map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between p-2.5 hover:bg-surface-elevated transition-colors"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <StatusBadge status={item.status} />
                            <div className="truncate">
                              <span className="font-mono text-xs font-medium text-fg block truncate">
                                {item.name}
                              </span>
                              <span className="text-[10px] font-mono text-fg-muted">
                                {item.id} • {item.queue}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2.5 shrink-0">
                            <span className="font-mono text-[11px] text-fg-secondary hidden sm:inline">
                              {item.latency}
                            </span>
                            {item.status === 'failed' ? (
                              <button
                                type="button"
                                onClick={() => handleReplay(item.id)}
                                className={cn(
                                  'flex items-center gap-1 rounded-[4px] px-2 py-0.5 text-[10px] font-mono border transition-all cursor-pointer',
                                  replayedJobs[item.id]
                                    ? 'bg-fg text-surface border-fg'
                                    : 'bg-surface text-fg border-border hover:bg-surface-elevated'
                                )}
                              >
                                <RotateCcw className={cn('h-2.5 w-2.5', replayedJobs[item.id] && 'animate-spin')} />
                                <span>{replayedJobs[item.id] ? 'Replaying...' : 'Replay'}</span>
                              </button>
                            ) : (
                              <span className="text-[10px] font-mono text-fg-muted">{item.worker}</span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeTab === 'worker-pool' && (
                  <div className="rounded-[var(--jobinn-radius-sm)] border border-border bg-surface p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between text-[11px] font-mono text-fg-muted">
                      <span>CONNECTED FLEET (12 NODES)</span>
                      <span className="text-success text-[10px]">✓ HEALTHY</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                      {[
                        { id: 'worker-us-east-1a', concurrency: '32/32', cpu: '48%' },
                        { id: 'worker-us-east-1b', concurrency: '28/32', cpu: '41%' },
                        { id: 'worker-eu-west-1a', concurrency: '16/32', cpu: '22%' },
                        { id: 'worker-gpu-pool-01', concurrency: '8/8', cpu: '89%' },
                      ].map((w) => (
                        <div key={w.id} className="rounded-[var(--jobinn-radius-sm)] border border-border p-2 bg-surface-elevated">
                          <div className="flex items-center justify-between text-fg text-xs font-medium">
                            <span className="truncate">{w.id}</span>
                            <span className="text-[10px] text-success">✓</span>
                          </div>
                          <div className="mt-1 flex justify-between text-[10px] text-fg-muted">
                            <span>Slots: {w.concurrency}</span>
                            <span>CPU: {w.cpu}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeTab === 'telemetry' && (
                  <div className="rounded-[var(--jobinn-radius-sm)] border border-border bg-surface p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between text-[11px] font-mono text-fg-muted">
                      <span>EXECUTION HISTOGRAM</span>
                      <span className="text-fg font-medium">99.992% SLA</span>
                    </div>
                    {/* Simulated histogram */}
                    <div className="flex items-end gap-1 h-16 pt-2">
                      {[35, 45, 60, 50, 75, 80, 65, 90, 85, 95, 100, 92, 88, 96, 100, 94, 98].map((h, i) => (
                        <div
                          key={i}
                          className="flex-1 rounded-t-[2px] bg-border-strong hover:bg-fg transition-all cursor-pointer"
                          style={{ height: `${h}%` }}
                          title={`Hour ${i}: ${h * 42} jobs`}
                        />
                      ))}
                    </div>
                    <div className="flex justify-between text-[10px] font-mono text-fg-muted">
                      <span>24h ago</span>
                      <span>12h ago</span>
                      <span>Realtime</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Bottom Quick Status Bar */}
              <div className="flex items-center justify-between border-t border-border bg-surface-elevated px-4 py-2 text-[11px] font-mono text-fg-secondary">
                <div className="flex items-center gap-1.5 text-fg-muted">
                  <span className="text-success">✓</span>
                  <span>Consensus synchronized • 0 lag</span>
                </div>
                <Link href="/app" className="text-fg hover:underline font-medium flex items-center gap-1">
                  Console <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </section>
  );
}
