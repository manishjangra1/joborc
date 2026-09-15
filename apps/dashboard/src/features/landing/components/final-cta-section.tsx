'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { LANDING_CONFIG } from '@/config/landing';
import { buttonVariants } from '@/components/ui/button';
import { ArrowRight, Check, Copy, Terminal, Github, Sparkles } from 'lucide-react';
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
    <SectionBackground className="py-16 sm:py-24 border-b border-border">
      {/* Centered Eyebrow Badge Over Section Border Line */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20">
        <div className="inline-flex items-center gap-1.5 rounded border border-border bg-bg px-2.5 py-0.5 text-[11px] font-mono uppercase tracking-widest text-fg-secondary shadow-xs">
          <Sparkles className="h-3 w-3 text-brand" />
          <span>GET STARTED</span>
        </div>
      </div>

      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <TechnicalCardFrame containerClassName="max-w-4xl mx-auto">
          {/* Inverted High-Contrast Callout Card */}
          <div className="rounded border border-neutral-800 bg-[#0A0A0A] text-neutral-100 p-8 sm:p-14 text-center shadow-lg relative overflow-hidden">
            {/* Ambient accent highlight */}
            <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-96 h-24 bg-brand/10 blur-3xl" />

            <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl lg:text-4xl max-w-2xl mx-auto leading-tight text-balance">
              {finalCta.headline}
            </h2>

            <p className="mt-3 text-xs sm:text-sm text-neutral-400 max-w-xl mx-auto leading-relaxed">
              {finalCta.subheading}
            </p>

            {/* Terminal Command Bar */}
            <div className="mt-6 flex justify-center">
              <div className="flex items-center gap-2.5 rounded border border-neutral-800 bg-[#121212] text-neutral-200 px-3.5 py-2 font-mono text-xs shadow-xs">
                <Terminal className="h-3.5 w-3.5 text-neutral-400" />
                <span className="text-neutral-300">{finalCta.installCommand}</span>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="ml-2 flex items-center gap-1 rounded bg-neutral-800 border border-neutral-700 text-neutral-200 hover:text-white hover:bg-neutral-700 px-2 py-0.5 text-[10px] transition-colors cursor-pointer"
                  aria-label="Copy SDK install command"
                >
                  {copied ? (
                    <>
                      <Check className="h-3 w-3 text-success" />
                      <span className="text-success">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3 text-neutral-400" />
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
                  'h-10 px-5 text-xs font-mono font-semibold gap-1.5 group shadow-xs'
                )}
              >
                <span>{finalCta.primaryCta.label}</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </Link>

              <Link
                href={finalCta.secondaryCta.href}
                className={cn(
                  'h-10 px-4 text-xs font-mono font-medium inline-flex items-center justify-center rounded border transition-colors',
                  'border-neutral-800 bg-[#121212] text-neutral-200 hover:text-white hover:bg-neutral-800'
                )}
              >
                <span>{finalCta.secondaryCta.label}</span>
              </Link>

              <a
                href="https://github.com/joborc/joborc"
                target="_blank"
                rel="noopener noreferrer"
                className={cn(
                  'h-10 px-4 text-xs font-mono font-medium gap-1.5 inline-flex items-center justify-center rounded border transition-colors',
                  'border-neutral-800 bg-[#121212] text-neutral-200 hover:text-white hover:bg-neutral-800'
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
