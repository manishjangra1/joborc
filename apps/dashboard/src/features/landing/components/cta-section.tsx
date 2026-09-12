'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { LANDING_CONFIG } from '@/config/landing';
import { buttonVariants } from '@/components/ui/button';
import { ArrowRight, Check, Copy, Terminal, Github } from 'lucide-react';
import { cn } from '@/lib/utils';

import { Card } from '@/components/ui/card';

export function CtaSection() {
  const { cta } = LANDING_CONFIG;
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(cta.terminalCommand);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  return (
    <section className="py-20 sm:py-28 border-b border-border bg-surface-elevated">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-10">
        <Card variant="inverted" padding="lg" className="text-center p-8 sm:p-14">
          <div className="inline-flex items-center gap-1.5 rounded-[4px] border border-border/40 bg-surface-elevated/40 px-2.5 py-1 text-[11px] font-mono uppercase tracking-widest text-fg-muted mb-6">
            <span>{cta.badge}</span>
          </div>

          <h2 className="text-2xl font-bold tracking-[-0.03em] sm:text-4xl max-w-2xl mx-auto leading-tight text-fg">
            {cta.headline}
          </h2>

          <p className="mt-3 max-w-lg mx-auto text-xs sm:text-sm text-fg-secondary leading-relaxed">
            {cta.subheading}
          </p>

          {/* Terminal install command */}
          <div className="mt-7 flex justify-center">
            <div className="flex items-center gap-2.5 rounded-[6px] border border-border/40 bg-surface-elevated/40 px-3.5 py-2 font-mono text-xs text-fg">
              <Terminal className="h-3.5 w-3.5 text-fg-secondary" />
              <span>{cta.terminalCommand}</span>
              <button
                type="button"
                onClick={handleCopy}
                className="ml-2 flex items-center gap-1 rounded bg-surface border border-border/40 px-2 py-0.5 text-[10px] text-fg hover:bg-surface-elevated transition-colors cursor-pointer"
                aria-label="Copy install command"
              >
                {copied ? <Check className="h-3 w-3 text-success" /> : <Copy className="h-3 w-3 text-fg-secondary" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>

          {/* Action CTAs */}
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href={cta.primaryCta.href}
              className={cn(
                buttonVariants({ variant: 'primary', size: 'lg' }),
                'text-xs font-mono font-semibold'
              )}
            >
              <span>{cta.primaryCta.label}</span>
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </Link>

            <Link
              href={cta.secondaryCta.href}
              className={cn(
                buttonVariants({ variant: 'secondary', size: 'lg' }),
                'text-xs font-mono font-medium'
              )}
            >
              <span>{cta.secondaryCta.label}</span>
            </Link>

            <a
              href="https://github.com/jobinn/jobinn"
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                buttonVariants({ variant: 'outline', size: 'lg' }),
                'text-xs font-mono font-medium'
              )}
            >
              <Github className="h-3.5 w-3.5" />
              <span>GitHub</span>
            </a>
          </div>
        </Card>
      </div>
    </section>
  );
}
