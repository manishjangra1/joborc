import React from 'react';
import { LANDING_CONFIG } from '@/config/landing';
import { SectionContainer } from '@/components/ui/section-container';

export function TestimonialsSection() {
  const { testimonials } = LANDING_CONFIG;

  return (
    <SectionContainer
      id="testimonials"
      eyebrow="ENGINEER PERSPECTIVE"
      title={testimonials.headline}
      className="bg-surface-elevated"
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {testimonials.items.map((item, idx) => (
          <div
            key={idx}
            className="flex flex-col justify-between rounded-[var(--jobinn-radius-sm)] border border-border bg-surface p-5 sm:p-6 shadow-sm hover:border-border-strong transition-colors"
          >
            <div>
              <p className="text-xs sm:text-sm text-fg leading-relaxed">
                &ldquo;{item.quote}&rdquo;
              </p>
            </div>

            <div className="mt-5 pt-3.5 border-t border-border">
              <p className="font-semibold text-xs text-fg">{item.author}</p>
              <p className="text-[11px] text-fg-muted">{item.role}</p>
              <p className="text-[10px] font-mono text-fg-muted mt-0.5">{item.companyCategory}</p>
              <div className="mt-2 text-[10px] font-mono text-success">
                ✓ {item.metrics}
              </div>
            </div>
          </div>
        ))}
      </div>
    </SectionContainer>
  );
}
