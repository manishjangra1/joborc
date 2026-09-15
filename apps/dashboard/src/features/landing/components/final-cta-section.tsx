'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { LANDING_CONFIG } from '@/config/landing';
import { buttonVariants } from '@/components/ui/button';
import { ArrowRight, Check, Copy, Terminal, Github } from 'lucide-react';
import { cn } from '@/lib/utils';
import { SectionBackground } from './section-background';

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
    <SectionBackground className="py-24 sm:py-36 border-b border-border bg-[#050505]">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8 text-center">
        <div className="max-w-3xl mx-auto space-y-7">
          {/* Headline */}
          <h2 className="text-3xl sm:text-6xl font-extrabold tracking-tight text-white font-sans leading-[1.08] text-balance">
            Ship the application. <br />
            <span className="text-brand">Let JobOrc run the work.</span>
          </h2>

          {/* Subheading */}
          <p className="text-base sm:text-lg text-neutral-400 max-w-xl mx-auto leading-relaxed font-sans">
            {finalCta.subheading}
          </p>

          {/* Copyable Terminal Command */}
          <div className="flex justify-center pt-2">
            <div className="flex items-center gap-3 rounded border border-neutral-800 bg-[#111111] text-neutral-200 px-4 py-2.5 font-mono text-xs shadow-md">
              <Terminal className="h-4 w-4 text-brand" />
              <span className="text-neutral-200 font-semibold">{finalCta.installCommand}</span>
              <button
                type="button"
                onClick={handleCopy}
                className="ml-2 flex items-center gap-1 rounded bg-neutral-800 border border-neutral-700 text-neutral-200 hover:text-white hover:bg-neutral-700 px-2.5 py-1 text-[11px] transition-colors cursor-pointer"
                aria-label="Copy SDK install command"
              >
                {copied ? (
                  <>
                    <Check className="h-3 w-3 text-success" />
                    <span className="text-success font-bold">Copied</span>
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

          {/* CTA Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3.5 pt-2">
            <Link
              href={finalCta.primaryCta.href}
              className={cn(
                buttonVariants({ variant: 'primary', size: 'lg' }),
                'h-11 px-6 text-xs font-mono font-semibold gap-2 group shadow-sm'
              )}
            >
              <span>{finalCta.primaryCta.label}</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>

            <Link
              href={finalCta.secondaryCta.href}
              className={cn(
                buttonVariants({ variant: 'secondary', size: 'lg' }),
                'h-11 px-5 text-xs font-mono font-medium'
              )}
            >
              <span>{finalCta.secondaryCta.label}</span>
            </Link>

            <a
              href="https://github.com/joborc/joborc"
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                'h-11 px-5 text-xs font-mono font-medium gap-2 inline-flex items-center justify-center rounded border transition-colors',
                'border-neutral-800 bg-[#121212] text-neutral-300 hover:text-white hover:bg-neutral-800'
              )}
            >
              <Github className="h-4 w-4" />
              <span>GitHub</span>
            </a>
          </div>
        </div>
      </div>
    </SectionBackground>
  );
}
