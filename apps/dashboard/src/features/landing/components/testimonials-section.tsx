import React from 'react';
import { LANDING_CONFIG } from '@/config/landing';
import { SectionContainer } from '@/components/ui/section-container';
import { Quote } from 'lucide-react';

export function TestimonialsSection() {
  const { testimonials } = LANDING_CONFIG;

  return (
    <SectionContainer
      id="testimonials"
      eyebrow="ENGINEER PERSPECTIVE"
      title={testimonials.headline}
      className="bg-bg"
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {testimonials.items.map((item, idx) => (
          <div
            key={idx}
            className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-6 shadow-sm hover:border-fg-muted transition-all"
          >
            <div>
              <Quote className="h-6 w-6 text-brand mb-4" />
              <p className="text-sm text-fg leading-relaxed italic">
                &ldquo;{item.quote}&rdquo;
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-border">
              <p className="font-bold text-xs text-fg">{item.author}</p>
              <p className="text-[11px] text-fg-secondary">{item.role}</p>
              <p className="text-[10px] font-mono text-fg-muted mt-1">{item.companyCategory}</p>
              <div className="mt-2 rounded bg-surface-elevated border border-border px-2 py-1 text-[10px] font-mono text-success">
                {item.metrics}
              </div>
            </div>
          </div>
        ))}
      </div>
    </SectionContainer>
  );
}
