import React from 'react';
import { LANDING_CONFIG } from '@/config/landing';
import { SectionContainer } from '@/components/ui/section-container';
import { Lock, Shield, CheckCircle2, ArrowRight } from 'lucide-react';
import Link from 'next/link';

export function EnterpriseSection() {
  const { enterprise } = LANDING_CONFIG;

  return (
    <SectionContainer
      id="enterprise"
      eyebrow="ENTERPRISE SECURITY & GOVERNANCE"
      title={enterprise.headline}
      subtitle={enterprise.subheading}
      className="bg-bg"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {enterprise.items.map((item, idx) => (
          <div
            key={idx}
            className="flex flex-col justify-between rounded-xl border border-border bg-surface p-5 transition-all hover:border-fg-muted hover:shadow-sm"
          >
            <div>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-elevated border border-border text-fg mb-3">
                <Lock className="h-4 w-4" />
              </div>
              <h4 className="font-bold text-sm text-fg tracking-tight mb-1.5">{item.title}</h4>
              <p className="text-xs text-fg-secondary leading-relaxed">{item.desc}</p>
            </div>
            <div className="mt-4 pt-3 border-t border-border/60 flex items-center gap-1 text-[10px] font-mono text-fg-muted">
              <span>ENTERPRISE GRADE</span>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-12 rounded-2xl border border-border bg-surface-elevated p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6">
        <div>
          <h4 className="font-bold text-lg text-fg">Need custom security questionnaires or VPC peering?</h4>
          <p className="text-xs sm:text-sm text-fg-secondary mt-1">
            Our infrastructure solutions team will deploy dedicated clusters in your cloud environment with custom SLAs.
          </p>
        </div>
        <Link
          href="/signup?plan=enterprise"
          className="inline-flex items-center gap-2 rounded-lg bg-fg px-5 py-2.5 text-xs sm:text-sm font-semibold text-surface hover:opacity-90 transition-opacity shrink-0"
        >
          Talk to solutions architect <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </SectionContainer>
  );
}
