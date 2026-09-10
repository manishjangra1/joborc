'use client';

import React, { useState } from 'react';
import { LANDING_CONFIG } from '@/config/landing';
import { SectionContainer } from '@/components/ui/section-container';
import { ArrowRight } from 'lucide-react';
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
      className="bg-surface-elevated"
    >
      <div className="rounded-[var(--jobinn-radius-sm)] border border-border bg-surface p-6 sm:p-8 shadow-card">
        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-border pb-4 mb-8">
          {dashboardShowcase.tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSelectedTabId(tab.id)}
              className={cn(
                'px-3 py-1.5 rounded-[6px] text-xs font-mono transition-all cursor-pointer',
                selectedTabId === tab.id
                  ? 'bg-fg text-surface font-medium shadow-sm'
                  : 'bg-surface-elevated text-fg-secondary hover:text-fg'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Detail Strip */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Description & Stats */}
          <div className="lg:col-span-5 space-y-5">
            <div>
              <h3 className="text-xl font-bold text-fg tracking-tight">
                {activeTab.title}
              </h3>
              <p className="mt-2 text-xs text-fg-secondary leading-relaxed">
                {activeTab.description}
              </p>
            </div>

            {/* Metric stat cards */}
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              {activeTab.stats.map((st, i) => (
                <div key={i} className="rounded-[var(--jobinn-radius-sm)] border border-border bg-surface-elevated p-3">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-fg-muted block">
                    {st.label}
                  </span>
                  <span className="text-lg font-bold font-mono text-fg mt-0.5 block">
                    {st.value}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-2">
              <Link
                href="/app"
                className="inline-flex items-center gap-1.5 text-xs font-mono font-medium text-fg hover:underline"
              >
                Launch live console <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* Right Visual Sandbox View */}
          <div className="lg:col-span-7 rounded-[var(--jobinn-radius-sm)] border border-border bg-surface-elevated p-5 space-y-3.5 font-mono text-xs">
            <div className="flex items-center justify-between border-b border-border pb-2.5">
              <span className="font-semibold text-fg uppercase tracking-wider text-[11px]">
                TELEMETRY FEED
              </span>
              <span className="text-[10px] text-fg-muted">12ms polling interval</span>
            </div>

            {/* Dynamic visual preview based on tab */}
            {activeTab.id === 'queues' && (
              <div className="space-y-2.5">
                {[
                  { name: 'critical-billing', active: 14, delayed: 0, failed: 0, rate: '2,400/m', bar: 85 },
                  { name: 'ai-embeddings', active: 128, delayed: 4, failed: 1, rate: '8,100/m', bar: 95 },
                  { name: 'webhooks-outbound', active: 42, delayed: 12, failed: 2, rate: '1,900/m', bar: 60 },
                  { name: 'nightly-reports', active: 2, delayed: 0, failed: 0, rate: '40/m', bar: 20 },
                ].map((q) => (
                  <div key={q.name} className="p-2.5 rounded-[var(--jobinn-radius-sm)] border border-border bg-surface space-y-1.5">
                    <div className="flex justify-between items-center text-fg text-xs font-medium">
                      <span>queue: {q.name}</span>
                      <span className="text-success">{q.rate}</span>
                    </div>
                    <div className="w-full bg-surface-elevated rounded-[var(--jobinn-radius-sm)] h-1 overflow-hidden">
                      <div className="bg-fg h-full rounded-[var(--jobinn-radius-sm)]" style={{ width: `${q.bar}%` }} />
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
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { id: 'worker-us-east-1a', status: 'Online', slots: '32/32', cpu: '42%' },
                  { id: 'worker-us-east-1b', status: 'Online', slots: '28/32', cpu: '39%' },
                  { id: 'worker-eu-central-1', status: 'Online', slots: '16/32', cpu: '18%' },
                  { id: 'worker-gpu-node-01', status: 'Online', slots: '8/8', cpu: '92%' },
                ].map((w) => (
                  <div key={w.id} className="p-2.5 rounded-[var(--jobinn-radius-sm)] border border-border bg-surface space-y-1">
                    <div className="flex justify-between items-center font-medium text-fg text-xs">
                      <span className="truncate">{w.id}</span>
                      <span className="text-success text-[10px]">✓</span>
                    </div>
                    <p className="text-[10px] text-fg-muted">Thread Slots: {w.slots}</p>
                    <p className="text-[10px] text-fg-muted">CPU Load: {w.cpu}</p>
                  </div>
                ))}
              </div>
            )}

            {activeTab.id === 'failures' && (
              <div className="space-y-2.5">
                <div className="p-3 rounded-[var(--jobinn-radius-sm)] border border-danger/30 bg-danger/5 space-y-2 text-danger">
                  <div className="flex justify-between items-center font-semibold text-xs">
                    <span>job_88192: webhook.dispatch</span>
                    <span className="text-[10px] uppercase border border-danger/30 px-1 rounded">
                      Attempt 3/3
                    </span>
                  </div>
                  <p className="text-[11px] opacity-90">
                    HTTP 502 Bad Gateway from upstream endpoint https://api.client.com/v1/event
                  </p>
                  <div className="flex items-center justify-between pt-1 text-[11px]">
                    <span className="text-fg-muted">DLQ preserved</span>
                    <span className="bg-fg text-surface px-2 py-0.5 rounded-[4px] font-medium text-[10px]">
                      1-Click Replay
                    </span>
                  </div>
                </div>
              </div>
            )}

            {activeTab.id === 'timeline' && (
              <div className="space-y-1.5 text-[11px]">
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
                  <span className="text-fg font-medium">00:00.092 — Job Finished Successfully</span>
                  <span className="text-success font-medium">88ms runtime</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </SectionContainer>
  );
}
