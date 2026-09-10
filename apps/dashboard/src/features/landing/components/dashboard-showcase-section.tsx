'use client';

import React, { useState } from 'react';
import { LANDING_CONFIG } from '@/config/landing';
import { SectionContainer } from '@/components/ui/section-container';
import { Activity, AlertTriangle, ArrowRight, CheckCircle2, Clock, Layers, RotateCcw, Server } from 'lucide-react';
import { cn } from '@/lib/utils';
import Link from 'next/link';

export function DashboardShowcaseSection() {
  const { dashboardShowcase } = LANDING_CONFIG;
  const [selectedTabId, setSelectedTabId] = useState(dashboardShowcase.tabs[0].id);

  const activeTab =
    dashboardShowcase.tabs.find((t) => t.id === selectedTabId) || dashboardShowcase.tabs[0];

  return (
    <SectionContainer
      id="dashboard"
      eyebrow="OPERATIONAL VISIBILITY"
      title={dashboardShowcase.headline}
      subtitle={dashboardShowcase.subheading}
      className="bg-bg"
    >
      <div className="rounded-2xl border border-border bg-surface p-6 sm:p-8 shadow-card">
        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-border pb-4 mb-8">
          {dashboardShowcase.tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSelectedTabId(tab.id)}
              className={cn(
                'px-4 py-2 rounded-lg text-xs font-mono font-medium transition-all cursor-pointer',
                selectedTabId === tab.id
                  ? 'bg-fg text-surface shadow-sm font-semibold'
                  : 'bg-surface-elevated text-fg-secondary hover:text-fg hover:bg-border/40'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Detail Strip */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Description & Stats */}
          <div className="lg:col-span-5 space-y-6">
            <div>
              <h3 className="text-2xl font-bold text-fg tracking-tight">
                {activeTab.title}
              </h3>
              <p className="mt-2 text-sm text-fg-secondary leading-relaxed">
                {activeTab.description}
              </p>
            </div>

            {/* Metric stat cards */}
            <div className="grid grid-cols-2 gap-3 pt-2">
              {activeTab.stats.map((st, i) => (
                <div key={i} className="rounded-xl border border-border bg-surface-elevated p-3.5">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-fg-muted block">
                    {st.label}
                  </span>
                  <span className="text-xl font-bold font-mono text-fg mt-1 block">
                    {st.value}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-2">
              <Link
                href="/app"
                className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-fg hover:underline"
              >
                Launch interactive live console <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* Right Visual Sandbox View */}
          <div className="lg:col-span-7 rounded-xl border border-border bg-surface-elevated p-5 shadow-sm space-y-4 font-mono text-xs">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <span className="font-semibold text-fg uppercase tracking-wider flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-brand" />
                Live Telemetry Feed
              </span>
              <span className="text-[11px] text-fg-muted">Refreshed in 12ms</span>
            </div>

            {/* Dynamic visual preview based on tab */}
            {activeTab.id === 'queues' && (
              <div className="space-y-3">
                {[
                  { name: 'critical-billing', active: 14, delayed: 0, failed: 0, rate: '2,400/m', bar: 85 },
                  { name: 'ai-embeddings', active: 128, delayed: 4, failed: 1, rate: '8,100/m', bar: 95 },
                  { name: 'webhooks-outbound', active: 42, delayed: 12, failed: 2, rate: '1,900/m', bar: 60 },
                  { name: 'nightly-reports', active: 2, delayed: 0, failed: 0, rate: '40/m', bar: 20 },
                ].map((q) => (
                  <div key={q.name} className="p-3 rounded-lg border border-border bg-surface space-y-2">
                    <div className="flex justify-between items-center text-fg font-medium">
                      <span>queue: {q.name}</span>
                      <span className="text-success">{q.rate}</span>
                    </div>
                    <div className="w-full bg-surface-elevated rounded-full h-1.5 overflow-hidden">
                      <div className="bg-brand h-full rounded-full" style={{ width: `${q.bar}%` }} />
                    </div>
                    <div className="flex justify-between text-[10px] text-fg-muted">
                      <span>Active: {q.active}</span>
                      <span>Delayed: {q.delayed}</span>
                      <span>Failed: {q.failed}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeTab.id === 'workers' && (
              <div className="grid grid-cols-2 gap-3">
                {[
                  { id: 'worker-us-east-1a', status: 'Online', slots: '32/32', cpu: '42%' },
                  { id: 'worker-us-east-1b', status: 'Online', slots: '28/32', cpu: '39%' },
                  { id: 'worker-eu-central-1', status: 'Online', slots: '16/32', cpu: '18%' },
                  { id: 'worker-gpu-node-01', status: 'Online', slots: '8/8', cpu: '92%' },
                ].map((w) => (
                  <div key={w.id} className="p-3 rounded-lg border border-border bg-surface space-y-1">
                    <div className="flex justify-between items-center font-semibold text-fg">
                      <span className="truncate">{w.id}</span>
                      <span className="h-1.5 w-1.5 rounded-full bg-success" />
                    </div>
                    <p className="text-[11px] text-fg-secondary">Thread Slots: {w.slots}</p>
                    <p className="text-[11px] text-fg-muted">CPU Load: {w.cpu}</p>
                  </div>
                ))}
              </div>
            )}

            {activeTab.id === 'failures' && (
              <div className="space-y-3">
                <div className="p-3 rounded-lg border border-danger/30 bg-danger/5 space-y-2 text-danger">
                  <div className="flex justify-between items-center font-semibold">
                    <span>job_88192: webhook.dispatch</span>
                    <span className="text-[10px] uppercase border border-danger/30 px-1.5 rounded">
                      Attempt 3/3
                    </span>
                  </div>
                  <p className="text-[11px] text-danger/90">
                    HTTP 502 Bad Gateway from upstream endpoint https://api.client.com/v1/event
                  </p>
                  <div className="flex items-center justify-between pt-1 text-[11px]">
                    <span className="text-fg-muted">Dead letter queue preserved</span>
                    <span className="bg-fg text-surface px-2 py-0.5 rounded font-semibold text-[10px]">
                      1-Click Replay Ready
                    </span>
                  </div>
                </div>
              </div>
            )}

            {activeTab.id === 'timeline' && (
              <div className="space-y-2 text-[11px]">
                <div className="flex items-center justify-between p-2 rounded bg-surface border border-border">
                  <span className="text-fg-secondary">00:00.000 — Client Enqueue SDK ACK</span>
                  <span className="text-fg-muted">0.4ms</span>
                </div>
                <div className="flex items-center justify-between p-2 rounded bg-surface border border-border">
                  <span className="text-fg-secondary">00:00.002 — Raft State Consensus Written</span>
                  <span className="text-fg-muted">1.8ms</span>
                </div>
                <div className="flex items-center justify-between p-2 rounded bg-surface border border-border">
                  <span className="text-fg-secondary">00:00.004 — Worker Heartbeat Lease Claim</span>
                  <span className="text-fg-muted">2.1ms</span>
                </div>
                <div className="flex items-center justify-between p-2 rounded bg-surface border border-border">
                  <span className="text-fg font-semibold">00:00.092 — Job Finished Successfully</span>
                  <span className="text-success font-semibold">88ms runtime</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </SectionContainer>
  );
}
