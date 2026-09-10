'use client';

import React, { useState } from 'react';
import { LANDING_CONFIG } from '@/config/landing';
import { SectionContainer } from '@/components/ui/section-container';
import {
  Activity,
  ArrowRight,
  Cpu,
  Layers,
  Server,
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
      className="bg-bg"
    >
      <div className="rounded-[var(--jobinn-radius-sm)] border border-border bg-surface p-6 sm:p-8 shadow-card space-y-6">
        {/* Architecture flow chain */}
        <div className="flex flex-col lg:flex-row items-center justify-between gap-2.5 overflow-x-auto pb-3">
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
                    'flex flex-col text-left rounded-[var(--jobinn-radius-sm)] border p-3.5 flex-1 min-w-[190px] transition-all cursor-pointer',
                    isSelected
                      ? 'border-fg bg-surface-elevated shadow-sm'
                      : 'border-border bg-surface hover:border-border-strong'
                  )}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex h-7 w-7 items-center justify-center rounded-[6px] bg-surface-elevated border border-border text-fg">
                      <Icon className="h-3.5 w-3.5" />
                    </div>
                    <span className="text-[10px] font-mono text-fg-muted">
                      0{index + 1}
                    </span>
                  </div>
                  <h4 className="font-bold text-xs text-fg tracking-tight">{node.title}</h4>
                  <p className="text-[10px] font-mono text-fg-muted mt-0.5">{node.subtitle}</p>
                </button>

                {!isLast && (
                  <div className="hidden lg:flex items-center justify-center text-fg-muted px-0.5">
                    <ArrowRight className="h-3.5 w-3.5 text-fg-secondary opacity-60" />
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>

        {/* Selected Architecture Node Deep Dive */}
        <div className="rounded-[var(--jobinn-radius-sm)] border border-border bg-surface-elevated p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-2xl">
            <span className="text-[10px] font-mono uppercase tracking-wider text-fg-muted font-medium">
              LAYER SPECIFICATION
            </span>
            <h3 className="text-lg font-bold text-fg">{selectedNode.title}</h3>
            <p className="text-xs text-fg-secondary leading-relaxed">{selectedNode.desc}</p>
          </div>

          <div className="rounded-[var(--jobinn-radius-sm)] border border-border bg-surface p-3.5 font-mono text-xs space-y-1 shrink-0 w-full md:w-auto">
            <div className="text-fg-muted text-[10px]">CONSENSUS MODEL</div>
            <div className="font-semibold text-fg">Raft State Machine + Multi-AZ</div>
            <div className="text-success text-[10px]">✓ Zero Single Point of Failure</div>
          </div>
        </div>
      </div>
    </SectionContainer>
  );
}
