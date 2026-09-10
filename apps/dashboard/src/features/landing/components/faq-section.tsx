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
      className="bg-bg"
    >
      <div className="mx-auto max-w-3xl divide-y divide-border border-y border-border">
        {faq.items.map((item) => {
          const isOpen = !!openItems[item.id];

          return (
            <div key={item.id} className="py-4">
              <button
                type="button"
                onClick={() => toggleItem(item.id)}
                className="flex w-full items-center justify-between text-left cursor-pointer group"
                aria-expanded={isOpen}
              >
                <span className="font-medium text-xs sm:text-sm text-fg group-hover:text-fg transition-colors pr-4">
                  {item.question}
                </span>
                <ChevronDown
                  className={cn(
                    'h-3.5 w-3.5 shrink-0 text-fg-muted transition-transform duration-150',
                    isOpen && 'rotate-180 text-fg'
                  )}
                />
              </button>

              {isOpen && (
                <div className="pt-2.5 text-xs text-fg-secondary leading-relaxed">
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
