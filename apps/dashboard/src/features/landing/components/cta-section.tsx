'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { LANDING_CONFIG } from '@/config/landing';
import { buttonVariants } from '@/components/ui/button';
import { ArrowRight, Check, Copy, Terminal, Github } from 'lucide-react';
import { cn } from '@/lib/utils';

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
    <section className="py-20 sm:py-28 border-b border-border bg-surface-elevated/20">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-10">
        <div className="rounded-3xl border border-border bg-[#111111] p-8 sm:p-14 text-center text-[#F8F8F8] shadow-card">
          <div className="inline-flex items-center gap-1.5 rounded-[4px] border border-border/40 bg-[#1E1E1E] px-2.5 py-1 text-[11px] font-mono uppercase tracking-widest text-[#D1D5DB] mb-6">
            <span>{cta.badge}</span>
          </div>

          <h2 className="text-2xl font-bold tracking-tight sm:text-4xl max-w-2xl mx-auto leading-tight">
            {cta.headline}
          </h2>

          <p className="mt-3 max-w-lg mx-auto text-xs sm:text-sm text-[#9AA0A6] leading-relaxed">
            {cta.subheading}
          </p>

          {/* Terminal install command */}
          <div className="mt-7 flex justify-center">
            <div className="flex items-center gap-2.5 rounded-[8px] border border-border/30 bg-[#161616] px-3.5 py-2 font-mono text-xs text-[#D1D5DB]">
              <Terminal className="h-3.5 w-3.5 text-[#9AA0A6]" />
              <span>{cta.terminalCommand}</span>
              <button
                type="button"
                onClick={handleCopy}
                className="ml-2 flex items-center gap-1 rounded bg-[#222222] px-2 py-0.5 text-[10px] text-[#F8F8F8] hover:bg-[#333333] transition-colors cursor-pointer"
                aria-label="Copy install command"
              >
                {copied ? <Check className="h-3 w-3 text-success" /> : <Copy className="h-3 w-3" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>

          {/* Action CTAs */}
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href={cta.primaryCta.href}
              className="inline-flex h-10 items-center gap-1.5 rounded-[10px] bg-fg px-5 text-xs font-semibold text-surface hover:opacity-90 transition-opacity shadow-sm"
            >
              <span>{cta.primaryCta.label}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>

            <Link
              href={cta.secondaryCta.href}
              className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-border/40 bg-[#1E1E1E] px-4 text-xs font-medium text-[#F8F8F8] hover:bg-[#2A2A2A] transition-colors"
            >
              <span>{cta.secondaryCta.label}</span>
            </Link>

            <a
              href="https://github.com/jobinn/jobinn"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-border/40 bg-[#1E1E1E] px-4 text-xs font-medium text-[#F8F8F8] hover:bg-[#2A2A2A] transition-colors"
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
