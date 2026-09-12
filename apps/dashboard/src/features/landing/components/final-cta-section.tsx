'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { LANDING_CONFIG } from '@/config/landing';
import { buttonVariants } from '@/components/ui/button';
import { ArrowRight, Check, Copy, Terminal, Github } from 'lucide-react';
import { cn } from '@/lib/utils';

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
    <section className="py-16 sm:py-24 border-b border-border bg-surface-elevated">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <div className="rounded border border-border bg-surface p-8 sm:p-14 text-center max-w-4xl mx-auto shadow-sm">
          <div className="inline-flex items-center gap-1.5 rounded border border-border bg-surface-elevated px-2.5 py-0.5 text-[11px] font-mono uppercase tracking-widest text-fg-muted mb-4">
            <span>GET STARTED TODAY</span>
          </div>

          <h2 className="text-2xl font-bold tracking-tight text-fg sm:text-3xl lg:text-4xl max-w-2xl mx-auto leading-tight">
            {finalCta.headline}
          </h2>

          <p className="mt-3 text-xs sm:text-sm text-fg-secondary max-w-xl mx-auto leading-relaxed">
            {finalCta.subheading}
          </p>

          {/* Terminal Command Bar */}
          <div className="mt-6 flex justify-center">
            <div className="flex items-center gap-2.5 rounded border border-border bg-surface-elevated px-3.5 py-2 font-mono text-xs text-fg shadow-xs">
              <Terminal className="h-3.5 w-3.5 text-fg-muted" />
              <span>{finalCta.installCommand}</span>
              <button
                type="button"
                onClick={handleCopy}
                className="ml-2 flex items-center gap-1 rounded bg-surface border border-border px-2 py-0.5 text-[10px] text-fg hover:bg-surface-elevated transition-colors cursor-pointer"
                aria-label="Copy SDK install command"
              >
                {copied ? (
                  <>
                    <Check className="h-3 w-3 text-success" />
                    <span className="text-success">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3 text-fg-secondary" />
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
                buttonVariants({ variant: 'secondary', size: 'lg' }),
                'h-10 px-4 text-xs font-mono font-medium'
              )}
            >
              <span>{finalCta.secondaryCta.label}</span>
            </Link>

            <a
              href="https://github.com/jobinn/jobinn"
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                buttonVariants({ variant: 'outline', size: 'lg' }),
                'h-10 px-4 text-xs font-mono font-medium gap-1.5'
              )}
            >
              <Github className="h-3.5 w-3.5" />
              <span>GitHub</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
