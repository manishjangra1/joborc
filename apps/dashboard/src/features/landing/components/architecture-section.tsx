'use client';

import React, { useState } from 'react';
import { LANDING_CONFIG } from '@/config/landing';
import { SectionContainer } from '@/components/ui/section-container';
import {
  Activity,
  ArrowRight,
  ChevronDown,
  Cpu,
  Database,
  Layers,
  Server,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export function ArchitectureSection() {
  const { architecture } = LANDING_CONFIG;
  const [activeNodeId, setActiveNodeId] = useState(architecture.nodes[2].id);

  const nodeIcons: Record<string, React.ElementType> = {
    app: Terminal,
    sdk: Cpu,
    core: Layers,
    workers: Server,
    obs: Activity,
  };

  const selectedNode =
    architecture.nodes.find((n) => n.id === activeNodeId) || architecture.nodes[2];

  return (
    <SectionContainer
      id="architecture"
      eyebrow="SYSTEM TOPOLOGY"
      title={architecture.headline}
      subtitle={architecture.subheading}
      className="bg-surface-elevated/40"
    >
      <div className="rounded-2xl border border-border bg-surface p-6 sm:p-8 shadow-card space-y-8">
        {/* Architecture flow chain */}
        <div className="flex flex-col lg:flex-row items-center justify-between gap-3 overflow-x-auto pb-4">
          {architecture.nodes.map((node, index) => {
            const Icon = nodeIcons[node.id] || Layers;
            const isSelected = node.id === activeNodeId;
            const isLast = index === architecture.nodes.length - 1;

            return (
              <React.Fragment key={node.id}>
                <button
                  type="button"
                  onClick={() => setActiveNodeId(node.id)}
                  className={cn(
                    'flex flex-col text-left rounded-xl border p-4 flex-1 min-w-[200px] transition-all cursor-pointer',
                    isSelected
                      ? 'border-fg bg-surface-elevated shadow-md ring-2 ring-brand/50'
                      : 'border-border bg-surface hover:border-fg-muted'
                  )}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-elevated border border-border text-fg">
                      <Icon className="h-4 w-4" />
                    </div>
                    <span className="text-[10px] font-mono uppercase tracking-wider text-fg-muted">
                      0{index + 1}
                    </span>
                  </div>
                  <h4 className="font-bold text-sm text-fg tracking-tight">{node.title}</h4>
                  <p className="text-[11px] font-mono text-fg-secondary mt-0.5">{node.subtitle}</p>
                </button>

                {!isLast && (
                  <div className="hidden lg:flex items-center justify-center text-fg-muted px-1">
                    <ArrowRight className="h-4 w-4 text-fg-secondary" />
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>

        {/* Selected Architecture Node Deep Dive */}
        <div className="rounded-xl border border-border bg-surface-elevated p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-brand" />
              <span className="text-xs font-mono font-semibold uppercase tracking-wider text-fg-secondary">
                ARCHITECTURE LAYER SPECIFICATION
              </span>
            </div>
            <h3 className="text-xl font-bold text-fg">{selectedNode.title}</h3>
            <p className="text-sm text-fg-secondary leading-relaxed">{selectedNode.desc}</p>
          </div>

          <div className="rounded-lg border border-border bg-surface p-4 font-mono text-xs space-y-1.5 shrink-0 w-full md:w-auto">
            <div className="text-fg-muted text-[11px]">FAULT TOLERANCE</div>
            <div className="font-semibold text-fg">Raft Consensus + Multi-AZ</div>
            <div className="text-success text-[11px]">Zero Single Point of Failure</div>
          </div>
        </div>
      </div>
    </SectionContainer>
  );
}
