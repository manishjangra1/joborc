'use client';

import React, { useState } from 'react';
import { LANDING_CONFIG } from '@/config/landing';
import { SectionContainer } from '@/components/ui/section-container';
import { StatusBadge } from '@/components/ui/status-badge';
import { ArrowRight, GitBranch } from 'lucide-react';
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
      className="bg-surface-elevated"
    >
      <div className="rounded-[var(--jobinn-radius-sm)] border border-border bg-surface p-6 sm:p-8 shadow-card overflow-hidden">
        {/* Visual DAG Header */}
        <div className="mb-6">
          <div className="flex items-center justify-between pb-3 border-b border-border text-xs font-mono text-fg-secondary">
            <span className="flex items-center gap-1.5 font-medium text-fg">
              <GitBranch className="h-3.5 w-3.5 text-fg-secondary" />
              pipeline: document-enrichment-dag
            </span>
            <span className="text-success text-[11px]">✓ STEP-LEVEL CHECKPOINTS</span>
          </div>

          {/* Interactive DAG Nodes Row */}
          <div className="mt-5 flex flex-wrap lg:flex-nowrap items-center gap-2.5 overflow-x-auto pb-3">
            {workflowBuilder.steps.map((step, index) => {
              const isSelected = step.id === selectedStepId;
              const isLast = index === workflowBuilder.steps.length - 1;

              return (
                <React.Fragment key={step.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedStepId(step.id)}
                    className={cn(
                      'flex flex-col text-left rounded-[var(--jobinn-radius-sm)] border p-3.5 min-w-[190px] flex-1 transition-all cursor-pointer',
                      isSelected
                        ? 'border-fg bg-surface-elevated shadow-sm'
                        : 'border-border bg-surface hover:border-border-strong'
                    )}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[10px] font-mono text-fg-muted uppercase">
                        Step 0{index + 1}
                      </span>
                      <StatusBadge status={step.status} />
                    </div>
                    <span className="font-semibold text-xs text-fg tracking-tight truncate">
                      {step.name}
                    </span>
                    <span className="text-[10px] font-mono text-fg-muted truncate mt-0.5">
                      {step.handler}
                    </span>
                    <div className="mt-2.5 flex items-center justify-between text-[10px] font-mono text-fg-muted border-t border-border/60 pt-1.5">
                      <span>{step.duration}</span>
                      <span>Retries: {step.retries}</span>
                    </div>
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
        </div>

        {/* Selected Step Inspector */}
        <div className="rounded-[var(--jobinn-radius-sm)] border border-border bg-surface-elevated p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-border gap-2">
            <div>
              <div className="flex items-center gap-2">
                <h4 className="font-bold text-sm text-fg">{activeStep.name}</h4>
                <span className="font-mono text-xs text-fg-muted">({activeStep.handler})</span>
              </div>
              <p className="text-xs text-fg-secondary mt-0.5">
                Checkpointed state, input parameters, and runtime result.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs font-mono text-fg-muted">
                Runtime: <strong className="text-fg">{activeStep.duration}</strong>
              </span>
              <StatusBadge status={activeStep.status} />
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Input payload */}
            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-fg-muted font-medium block mb-1.5">
                Input Payload
              </span>
              <div className="rounded-[6px] border border-border bg-surface p-3 font-mono text-xs text-fg overflow-x-auto">
                <pre>{activeStep.input}</pre>
              </div>
            </div>

            {/* Output payload */}
            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-fg-muted font-medium block mb-1.5">
                Checkpoint Output
              </span>
              <div className="rounded-[6px] border border-border bg-surface p-3 font-mono text-xs text-fg-secondary overflow-x-auto">
                <pre>{activeStep.output}</pre>
              </div>
            </div>
          </div>
        </div>
      </div>
    </SectionContainer>
  );
}
