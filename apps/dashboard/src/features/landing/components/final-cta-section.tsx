'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Copy, Check, Terminal, Sparkles } from 'lucide-react';
import { LANDING_CONFIG } from '@/config/landing';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { NarrativeSpineNode } from './narrative-spine';

export function FinalCtaSection() {
  const { finalCta } = LANDING_CONFIG;
  const [copied, setCopied] = useState(false);

  const installCommand = 'pnpm add @joborc/sdk';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(installCommand);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  return (
    <section className="py-28 sm:py-36 bg-[#080C15] text-neutral-100 text-center relative overflow-hidden">
      {/* Ambient background glow */}
      <div className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-brand/10 blur-[140px] rounded-full" />

      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Narrative Milestone Node */}
        <div className="flex justify-center mb-8">
          <NarrativeSpineNode
            icon={Sparkles}
            label="07 / PRODUCTION DEPLOYMENT"
            sublabel="Scale asynchronous jobs reliably"
            active={true}
          />
        </div>

        <div className="max-w-3xl mx-auto space-y-8">
          <h2 className="text-4xl sm:text-7xl font-extrabold tracking-tight text-white font-sans leading-[1.05] text-balance">
            You build the application. <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand via-[#E07A4A] to-amber-300">
              JobOrc runs the work.
            </span>
          </h2>

          <p className="text-base sm:text-xl text-neutral-400 font-sans max-w-xl mx-auto leading-relaxed">
            {finalCta.subheading}
          </p>

          {/* Copyable Install Bar */}
          <div className="flex justify-center pt-2">
            <div className="flex items-center gap-3 rounded-lg border border-neutral-800 bg-[#0B0F19] text-neutral-200 px-4 py-2 font-mono text-xs shadow-md">
              <Terminal className="h-4 w-4 text-brand" />
              <span className="text-neutral-200 font-semibold">{installCommand}</span>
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

          <div className="flex flex-wrap items-center justify-center gap-3.5 pt-2">
            <Link
              href={finalCta.primaryCta.href}
              className={cn(
                buttonVariants({ variant: 'primary', size: 'lg' }),
                'h-11 px-6 text-xs font-mono font-semibold gap-2 group shadow-[0_0_20px_rgba(198,93,46,0.3)]'
              )}
            >
              <span>{finalCta.primaryCta.label}</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>

            <Link
              href={finalCta.secondaryCta.href}
              className={cn(
                buttonVariants({ variant: 'secondary', size: 'lg' }),
                'h-11 px-5 text-xs font-mono font-medium border-neutral-700 bg-neutral-900/80 text-neutral-200 hover:text-white hover:bg-neutral-800'
              )}
            >
              <span>{finalCta.secondaryCta.label}</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
