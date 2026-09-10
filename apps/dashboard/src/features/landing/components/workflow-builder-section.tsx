'use client';

import React, { useState } from 'react';
import { LANDING_CONFIG } from '@/config/landing';
import { SectionContainer } from '@/components/ui/section-container';
import { StatusBadge } from '@/components/ui/status-badge';
import { ArrowRight, CheckCircle2, ChevronRight, FileText, GitBranch, Layers, Play, Sparkles, Terminal } from 'lucide-react';
import { cn } from '@/lib/utils';

export function WorkflowBuilderSection() {
  const { workflowBuilder } = LANDING_CONFIG;
  const [selectedStepId, setSelectedStepId] = useState(workflowBuilder.steps[0].id);

  const activeStep =
    workflowBuilder.steps.find((s) => s.id === selectedStepId) || workflowBuilder.steps[0];

  return (
    <SectionContainer
      id="workflows"
      eyebrow="WORKFLOW ORCHESTRATION"
      title={workflowBuilder.headline}
      subtitle={workflowBuilder.subheading}
      className="bg-bg"
    >
      <div className="rounded-2xl border border-border bg-surface p-6 sm:p-8 shadow-card overflow-hidden">
        {/* Visual DAG Interactive Flow Nodes */}
        <div className="mb-8">
          <div className="flex items-center justify-between pb-4 border-b border-border text-xs font-mono text-fg-secondary">
            <span className="flex items-center gap-2 font-semibold text-fg">
              <GitBranch className="h-4 w-4 text-brand" />
              workflow: document-enrichment-dag
            </span>
            <span className="text-success flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-success animate-pulse" />
              EXECUTION IN PROGRESS
            </span>
          </div>

          {/* Interactive DAG Nodes Row */}
          <div className="mt-6 flex flex-wrap lg:flex-nowrap items-center gap-3 overflow-x-auto pb-4">
            {workflowBuilder.steps.map((step, index) => {
              const isSelected = step.id === selectedStepId;
              const isLast = index === workflowBuilder.steps.length - 1;

              return (
                <React.Fragment key={step.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedStepId(step.id)}
                    className={cn(
                      'flex flex-col text-left rounded-xl border p-4 min-w-[200px] flex-1 transition-all duration-200 cursor-pointer',
                      isSelected
                        ? 'border-fg bg-surface-elevated shadow-md ring-2 ring-brand/50'
                        : 'border-border bg-surface hover:border-fg-muted'
                    )}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[10px] font-mono text-fg-muted uppercase">
                        Step 0{index + 1}
                      </span>
                      <StatusBadge status={step.status} />
                    </div>
                    <span className="font-semibold text-xs text-fg tracking-tight truncate">
                      {step.name}
                    </span>
                    <span className="text-[11px] font-mono text-fg-secondary truncate mt-0.5">
                      {step.handler}
                    </span>
                    <div className="mt-3 flex items-center justify-between text-[10px] font-mono text-fg-muted border-t border-border/60 pt-2">
                      <span>{step.duration}</span>
                      <span>Retries: {step.retries}</span>
                    </div>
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
        </div>

        {/* Selected Step Inspector */}
        <div className="rounded-xl border border-border bg-surface-elevated p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-border gap-2">
            <div>
              <div className="flex items-center gap-2">
                <h4 className="font-bold text-base text-fg">{activeStep.name}</h4>
                <span className="font-mono text-xs text-fg-muted">({activeStep.handler})</span>
              </div>
              <p className="text-xs text-fg-secondary mt-0.5">
                Inspect checkpointed state, input payload, and step runtime outputs.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs font-mono text-fg-muted">
                Runtime: <strong className="text-fg">{activeStep.duration}</strong>
              </span>
              <StatusBadge status={activeStep.status} />
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Input payload */}
            <div>
              <span className="text-xs font-mono font-semibold text-fg-secondary uppercase tracking-wider block mb-2">
                Step Input Data
              </span>
              <div className="rounded-lg border border-border bg-[#111111] p-4 font-mono text-xs text-[#E5E7EB] overflow-x-auto">
                <pre>{activeStep.input}</pre>
              </div>
            </div>

            {/* Output payload */}
            <div>
              <span className="text-xs font-mono font-semibold text-fg-secondary uppercase tracking-wider block mb-2">
                Step Output / Checkpoint State
              </span>
              <div className="rounded-lg border border-border bg-[#111111] p-4 font-mono text-xs text-[#D9FF3F] overflow-x-auto">
                <pre>{activeStep.output}</pre>
              </div>
            </div>
          </div>
        </div>
      </div>
    </SectionContainer>
  );
}
