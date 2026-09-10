import React from 'react';
import { LANDING_CONFIG } from '@/config/landing';
import { SectionContainer } from '@/components/ui/section-container';
import { Lock, ArrowRight } from 'lucide-react';
import Link from 'next/link';

export function EnterpriseSection() {
  const { enterprise } = LANDING_CONFIG;

  return (
    <SectionContainer
      id="enterprise"
      eyebrow="ENTERPRISE SECURITY & GOVERNANCE"
      title={enterprise.headline}
      subtitle={enterprise.subheading}
      className="bg-surface-elevated"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {enterprise.items.map((item, idx) => (
          <div
            key={idx}
            className="flex flex-col justify-between rounded-[var(--jobinn-radius-sm)] border border-border bg-surface p-4 transition-colors hover:border-border-strong"
          >
            <div>
              <div className="flex h-7 w-7 items-center justify-center rounded-[6px] bg-surface-elevated border border-border text-fg mb-3">
                <Lock className="h-3.5 w-3.5" />
              </div>
              <h4 className="font-semibold text-xs text-fg tracking-tight mb-1">{item.title}</h4>
              <p className="text-xs text-fg-muted leading-relaxed">{item.desc}</p>
            </div>
            <div className="mt-4 pt-2.5 border-t border-border/60 flex items-center gap-1 text-[10px] font-mono text-fg-muted">
              <span>ENTERPRISE READY</span>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-10 rounded-[var(--jobinn-radius-sm)] border border-border bg-surface p-6 sm:p-7 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-sm">
        <div className="space-y-1">
          <h4 className="font-bold text-base text-fg">Need custom security questionnaires or private VPC peering?</h4>
          <p className="text-xs text-fg-secondary">
            Deploy dedicated single-tenant clusters in your AWS, GCP, or Azure VPC with signed BAAs and 15-min SLA response times.
          </p>
        </div>
        <Link
          href="/signup?plan=enterprise"
          className="inline-flex items-center gap-1.5 rounded-[8px] bg-fg px-4 py-2 text-xs font-medium text-surface hover:opacity-90 transition-opacity shrink-0"
        >
          Talk to solutions team <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </SectionContainer>
  );
}
