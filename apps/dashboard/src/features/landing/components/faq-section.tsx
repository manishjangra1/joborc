'use client';

import React, { useState } from 'react';
import { LANDING_CONFIG } from '@/config/landing';
import { SectionContainer } from '@/components/ui/section-container';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

export function FaqSection() {
  const { faq } = LANDING_CONFIG;
  const [openItems, setOpenItems] = useState<Record<string, boolean>>({
    'faq-1': true,
  });

  const toggleItem = (id: string) => {
    setOpenItems((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <SectionContainer
      id="faq"
      eyebrow="TECHNICAL INQUIRIES"
      title={faq.headline}
      subtitle={faq.subheading}
      className="bg-surface-elevated/40"
    >
      <div className="mx-auto max-w-3xl space-y-3">
        {faq.items.map((item) => {
          const isOpen = !!openItems[item.id];

          return (
            <div
              key={item.id}
              className="rounded-xl border border-border bg-surface overflow-hidden shadow-sm transition-all"
            >
              <button
                type="button"
                onClick={() => toggleItem(item.id)}
                className="flex w-full items-center justify-between p-5 text-left transition-colors hover:bg-surface-elevated cursor-pointer"
                aria-expanded={isOpen}
              >
                <span className="font-semibold text-sm sm:text-base text-fg pr-4">
                  {item.question}
                </span>
                <ChevronDown
                  className={cn(
                    'h-4 w-4 shrink-0 text-fg-secondary transition-transform duration-200',
                    isOpen && 'rotate-180 text-fg'
                  )}
                />
              </button>

              {isOpen && (
                <div className="border-t border-border px-5 pb-5 pt-3 text-xs sm:text-sm text-fg-secondary leading-relaxed bg-surface-elevated/20">
                  {item.answer}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </SectionContainer>
  );
}
