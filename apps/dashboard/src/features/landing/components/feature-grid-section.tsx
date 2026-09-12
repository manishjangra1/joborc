import React from 'react';
import { SectionContainer } from '@/components/ui/section-container';
import { Card } from '@/components/ui/card';
import {
  Activity,
  CalendarClock,
  GitBranch,
  Layers,
  RotateCcw,
  ScrollText,
  Server,
} from 'lucide-react';

export function FeatureGridSection() {
  return (
    <SectionContainer
      id="features"
      eyebrow="CAPABILITIES"
      title="Everything you need to run background workloads"
      subtitle="A complete infrastructure surface engineered for determinism, sub-millisecond dispatch, and total operational visibility."
      className="bg-bg"
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* BENTO CARD 1: Distributed Queue Engine (Spans 2 cols) */}
        <Card
          variant="default"
          padding="lg"
          className="md:col-span-2 flex flex-col justify-between hover:border-border-strong transition-colors"
        >
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-[10px] font-mono uppercase tracking-widest text-fg-muted font-semibold">
                CORE ENGINE
              </span>
              <div className="flex h-7 w-7 items-center justify-center rounded-[6px] bg-surface-elevated border border-border text-fg">
                <Layers className="h-3.5 w-3.5" />
              </div>
            </div>
            <h3 className="text-lg font-bold text-fg tracking-tight">
              Distributed Queue Engine
            </h3>
            <p className="mt-1.5 text-xs text-fg-secondary leading-relaxed max-w-xl">
              Fair scheduling across tenants, priority queues, rate-limiting, and strict concurrency limits per worker or queue partition.
            </p>
          </div>

          {/* Micro Visualizer */}
          <div className="mt-6 rounded-[var(--jobinn-radius-sm)] border border-border bg-surface-elevated p-4 font-mono text-xs space-y-3">
            <div className="flex justify-between items-center text-[11px] text-fg-muted border-b border-border/60 pb-2">
              <span>ACTIVE PARTITION CONCURRENCY</span>
              <span className="text-success font-medium">✓ 14 QUEUES OPTIMAL</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="p-2 rounded border border-border bg-surface text-center">
                <span className="text-[10px] text-fg-muted block">critical-billing</span>
                <span className="font-bold text-fg text-sm">2,400/m</span>
              </div>
              <div className="p-2 rounded border border-border bg-surface text-center">
                <span className="text-[10px] text-fg-muted block">ai-inference</span>
                <span className="font-bold text-fg text-sm">8,120/m</span>
              </div>
              <div className="p-2 rounded border border-border bg-surface text-center">
                <span className="text-[10px] text-fg-muted block">webhooks-out</span>
                <span className="font-bold text-fg text-sm">1,900/m</span>
              </div>
            </div>
          </div>
        </Card>

        {/* BENTO CARD 2: Smart Retries & DLQ (Spans 1 col) */}
        <Card
          variant="default"
          padding="lg"
          className="flex flex-col justify-between hover:border-border-strong transition-colors"
        >
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-[10px] font-mono uppercase tracking-widest text-fg-muted font-semibold">
                FAULT TOLERANCE
              </span>
              <div className="flex h-7 w-7 items-center justify-center rounded-[6px] bg-surface-elevated border border-border text-fg">
                <RotateCcw className="h-3.5 w-3.5" />
              </div>
            </div>
            <h3 className="text-lg font-bold text-fg tracking-tight">
              Smart Retries & DLQ
            </h3>
            <p className="mt-1.5 text-xs text-fg-secondary leading-relaxed">
              Exponential backoff with full jitter, configurable max attempts, and safe 1-click dead-letter UI replays.
            </p>
          </div>

          <div className="mt-6 rounded-[var(--jobinn-radius-sm)] border border-border bg-surface-elevated p-3 font-mono text-xs space-y-1.5">
            <div className="text-[10px] text-fg-muted">BACKOFF ALGORITHM</div>
            <div className="text-fg font-medium text-[11px] font-mono">
              t = min(max_ms, base * 2^attempt + jitter)
            </div>
            <div className="text-[10px] text-success">✓ Zero Lost Payloads Guarantee</div>
          </div>
        </Card>

        {/* BENTO CARD 3: Distributed Scheduler (Spans 1 col) */}
        <Card
          variant="default"
          padding="lg"
          className="flex flex-col justify-between hover:border-border-strong transition-colors"
        >
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-[10px] font-mono uppercase tracking-widest text-fg-muted font-semibold">
                SCHEDULING
              </span>
              <div className="flex h-7 w-7 items-center justify-center rounded-[6px] bg-surface-elevated border border-border text-fg">
                <CalendarClock className="h-3.5 w-3.5" />
              </div>
            </div>
            <h3 className="text-lg font-bold text-fg tracking-tight">
              Distributed Scheduler
            </h3>
            <p className="mt-1.5 text-xs text-fg-secondary leading-relaxed">
              Cron schedules and ISO intervals with distributed lease locking. Zero duplicate cron runs.
            </p>
          </div>

          <div className="mt-6 rounded-[var(--jobinn-radius-sm)] border border-border bg-surface-elevated p-3 font-mono text-xs space-y-1.5">
            <div className="text-[10px] text-fg-muted">CRON LEASE LOCK</div>
            <div className="text-fg font-medium text-[11px]">0 2 * * * (daily-sync)</div>
            <div className="text-[10px] text-success">✓ Raft Consensus Master-Elect</div>
          </div>
        </Card>

        {/* BENTO CARD 4: DAG Workflow Orchestration (Spans 2 cols) */}
        <Card
          variant="inverted"
          padding="lg"
          className="md:col-span-2 flex flex-col justify-between hover:border-border-strong transition-colors"
        >
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-[10px] font-mono uppercase tracking-widest text-fg-muted font-semibold">
                ORCHESTRATION
              </span>
              <div className="flex h-7 w-7 items-center justify-center rounded-[6px] bg-surface-elevated border border-border/40 text-fg">
                <GitBranch className="h-3.5 w-3.5" />
              </div>
            </div>
            <h3 className="text-lg font-bold text-fg tracking-tight">
              DAG Workflow Orchestration
            </h3>
            <p className="mt-1.5 text-xs text-fg-secondary leading-relaxed max-w-xl">
              Chain multi-step pipelines as code with step-level checkpointing, conditional branches, and automatic recovery.
            </p>
          </div>

          {/* Micro DAG */}
          <div className="mt-6 flex items-center gap-2 overflow-x-auto text-[11px] font-mono">
            <div className="p-2.5 rounded border border-border/40 bg-surface-elevated/40 text-fg shrink-0">
              <span>01. Ingest PDF</span>
              <span className="text-fg-muted block text-[10px]">142ms</span>
            </div>
            <span className="text-fg-muted">→</span>
            <div className="p-2.5 rounded border border-border/40 bg-surface-elevated/40 text-fg shrink-0">
              <span>02. OCR Extract</span>
              <span className="text-fg-muted block text-[10px]">620ms</span>
            </div>
            <span className="text-fg-muted">→</span>
            <div className="p-2.5 rounded border border-border/40 bg-surface-elevated/40 text-fg shrink-0">
              <span>03. Embeddings</span>
              <span className="text-success block text-[10px]">running...</span>
            </div>
            <span className="text-fg-muted">→</span>
            <div className="p-2.5 rounded border border-border/40 bg-surface-elevated/40 text-fg-muted shrink-0">
              <span>04. Webhook</span>
              <span className="text-fg-muted block text-[10px]">idle</span>
            </div>
          </div>
        </Card>

        {/* BENTO CARD 5: Worker Fleet Management (Spans 1 col) */}
        <Card
          variant="default"
          padding="lg"
          className="flex flex-col justify-between hover:border-border-strong transition-colors"
        >
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-[10px] font-mono uppercase tracking-widest text-fg-muted font-semibold">
                FLEET BALANCING
              </span>
              <div className="flex h-7 w-7 items-center justify-center rounded-[6px] bg-surface-elevated border border-border text-fg">
                <Server className="h-3.5 w-3.5" />
              </div>
            </div>
            <h3 className="text-lg font-bold text-fg tracking-tight">
              Worker Fleet Balancing
            </h3>
            <p className="mt-1.5 text-xs text-fg-secondary leading-relaxed">
              Auto worker discovery, heartbeat liveness, graceful drain timeouts during deploys, and load-aware backpressure.
            </p>
          </div>

          <div className="mt-6 rounded-[var(--jobinn-radius-sm)] border border-border bg-surface-elevated p-3 font-mono text-xs space-y-1">
            <div className="flex justify-between text-[11px] text-fg">
              <span>Fleet Online</span>
              <span className="text-success">64 Nodes</span>
            </div>
            <div className="flex justify-between text-[10px] text-fg-muted">
              <span>Heartbeat Interval</span>
              <span>2,000ms</span>
            </div>
          </div>
        </Card>

        {/* BENTO CARD 6: Structured Logs & Telemetry (Spans 2 cols) */}
        <Card
          variant="default"
          padding="lg"
          className="md:col-span-2 flex flex-col justify-between hover:border-border-strong transition-colors"
        >
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-[10px] font-mono uppercase tracking-widest text-fg-muted font-semibold">
                OBSERVABILITY
              </span>
              <div className="flex h-7 w-7 items-center justify-center rounded-[6px] bg-surface-elevated border border-border text-fg">
                <ScrollText className="h-3.5 w-3.5" />
              </div>
            </div>
            <h3 className="text-lg font-bold text-fg tracking-tight">
              Structured Per-Job Logs & Telemetry
            </h3>
            <p className="mt-1.5 text-xs text-fg-secondary leading-relaxed max-w-xl">
              Contextual stdout/stderr streams tagged by jobId, queue partition, attempt count, and worker instance.
            </p>
          </div>

          {/* Micro Log stream */}
          <div className="mt-6 rounded-[var(--jobinn-radius-sm)] border border-border bg-surface-elevated p-3.5 font-mono text-xs text-fg-secondary space-y-1.5 overflow-x-auto">
            <div className="flex items-center gap-2">
              <span className="text-fg-muted text-[10px]">14:02:11.412</span>
              <span className="text-fg">[info]</span>
              <span className="text-fg-secondary">[job:88a101] claimed by worker:us-east-1a</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-fg-muted text-[10px]">14:02:11.554</span>
              <span className="text-fg">[info]</span>
              <span className="text-fg-secondary">[job:88a101] execution completed in 142ms</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-fg-muted text-[10px]">14:02:11.555</span>
              <span className="text-success font-medium">[ack]</span>
              <span className="text-fg font-medium">state committed to raft log partition #0</span>
            </div>
          </div>
        </Card>
      </div>
    </SectionContainer>
  );
}
