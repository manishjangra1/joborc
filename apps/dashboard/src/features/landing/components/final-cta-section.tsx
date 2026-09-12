'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { LANDING_CONFIG } from '@/config/landing';
import { buttonVariants } from '@/components/ui/button';
import { ArrowRight, Check, Copy, Terminal, Github } from 'lucide-react';
import { cn } from '@/lib/utils';
import { SectionBackground } from './section-background';
import { TechnicalCardFrame } from './technical-card-frame';

export function FinalCtaSection() {
  const { finalCta } = LANDING_CONFIG;
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(finalCta.installCommand);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  return (
    <SectionBackground
      variant="cta"
      glow="brand"
      className="py-16 sm:py-24 border-b border-border bg-surface-elevated/30"
    >
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <TechnicalCardFrame
          headerTag="SYS // INITIALIZE"
          ambientGlow={true}
          cornerMarkers={true}
          containerClassName="max-w-4xl mx-auto"
        >
          {/* Inverted High-Contrast Callout Card */}
          <div className="rounded border border-[#262626] bg-[#0A0A0A] text-[#FAFAF8] dark:border-[#D1D5DB] dark:bg-[#FAFAF8] dark:text-[#0A0A0A] p-8 sm:p-14 text-center shadow-sm">
          <div className="inline-flex items-center gap-1.5 rounded border border-[#333333] bg-[#181818] text-neutral-300 dark:border-[#D1D5DB] dark:bg-[#E5E7EB] dark:text-neutral-700 px-2.5 py-0.5 text-[11px] font-mono uppercase tracking-widest mb-4">
            <span className="text-brand font-bold text-[10px]">●</span>
            <span>GET STARTED TODAY</span>
          </div>

          <h2 className="text-2xl font-bold tracking-tight text-white dark:text-[#0A0A0A] sm:text-3xl lg:text-4xl max-w-2xl mx-auto leading-tight">
            {finalCta.headline}
          </h2>

          <p className="mt-3 text-xs sm:text-sm text-neutral-300 dark:text-neutral-600 max-w-xl mx-auto leading-relaxed">
            {finalCta.subheading}
          </p>

          {/* Terminal Command Bar */}
          <div className="mt-6 flex justify-center">
            <div className="flex items-center gap-2.5 rounded border border-[#333333] bg-[#141414] text-white dark:border-[#D1D5DB] dark:bg-[#F0F1ED] dark:text-[#0A0A0A] px-3.5 py-2 font-mono text-xs shadow-xs">
              <Terminal className="h-3.5 w-3.5 text-neutral-400 dark:text-neutral-500" />
              <span>{finalCta.installCommand}</span>
              <button
                type="button"
                onClick={handleCopy}
                className="ml-2 flex items-center gap-1 rounded bg-[#222222] border border-[#444444] text-white hover:bg-[#2A2A2A] dark:bg-white dark:border-[#D1D5DB] dark:text-[#0A0A0A] dark:hover:bg-[#E5E7EB] px-2 py-0.5 text-[10px] transition-colors cursor-pointer"
                aria-label="Copy SDK install command"
              >
                {copied ? (
                  <>
                    <Check className="h-3 w-3 text-success" />
                    <span className="text-success">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3 text-neutral-400 dark:text-neutral-500" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Action CTAs */}
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href={finalCta.primaryCta.href}
              className={cn(
                buttonVariants({ variant: 'primary', size: 'lg' }),
                'h-10 px-5 text-xs font-mono font-semibold gap-1.5 group'
              )}
            >
              <span>{finalCta.primaryCta.label}</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>

            <Link
              href={finalCta.secondaryCta.href}
              className={cn(
                'h-10 px-4 text-xs font-mono font-medium inline-flex items-center justify-center rounded border transition-colors',
                'border-[#333333] bg-[#141414] text-white hover:bg-[#222222] dark:border-[#D1D5DB] dark:bg-white dark:text-[#0A0A0A] dark:hover:bg-[#F0F1ED]'
              )}
            >
              <span>{finalCta.secondaryCta.label}</span>
            </Link>

            <a
              href="https://github.com/jobinn/jobinn"
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                'h-10 px-4 text-xs font-mono font-medium gap-1.5 inline-flex items-center justify-center rounded border transition-colors',
                'border-[#333333] bg-[#141414] text-white hover:bg-[#222222] dark:border-[#D1D5DB] dark:bg-white dark:text-[#0A0A0A] dark:hover:bg-[#F0F1ED]'
              )}
            >
              <Github className="h-3.5 w-3.5" />
              <span>GitHub</span>
            </a>
          </div>
        </div>
      </TechnicalCardFrame>
      </div>
    </SectionBackground>
  );
}
