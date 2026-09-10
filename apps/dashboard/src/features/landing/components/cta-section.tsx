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
    <section className="relative py-20 sm:py-28 border-b border-border bg-bg overflow-hidden">
      {/* Glow background accent */}
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 -z-10 h-[300px] w-[500px] opacity-20 blur-[100px] rounded-full pointer-events-none"
        style={{ background: 'var(--jobinn-color-brand)' }}
      />

      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-10">
        <div className="rounded-3xl border-2 border-fg bg-[#111111] p-8 sm:p-14 text-center text-[#F8F8F8] shadow-2xl relative overflow-hidden">
          {/* Badge */}
          <div className="inline-flex items-center gap-1.5 rounded-full border border-border/30 bg-[#1E1E1E] px-3 py-1 text-xs font-mono uppercase tracking-wider text-brand mb-6">
            <span className="h-1.5 w-1.5 rounded-full bg-brand" />
            {cta.badge}
          </div>

          <h2 className="text-3xl font-extrabold tracking-tight sm:text-5xl max-w-3xl mx-auto leading-tight">
            {cta.headline}
          </h2>

          <p className="mt-4 max-w-xl mx-auto text-sm sm:text-base text-[#9AA0A6] leading-relaxed">
            {cta.subheading}
          </p>

          {/* Terminal install pill */}
          <div className="mt-8 flex justify-center">
            <div className="flex items-center gap-3 rounded-xl border border-border/30 bg-[#161616] px-4 py-2.5 font-mono text-xs sm:text-sm text-[#D1D5DB]">
              <Terminal className="h-4 w-4 text-brand" />
              <span>{cta.terminalCommand}</span>
              <button
                type="button"
                onClick={handleCopy}
                className="ml-2 flex items-center gap-1 rounded bg-[#222222] px-2 py-1 text-[11px] text-[#F8F8F8] hover:bg-[#333333] transition-colors"
                aria-label="Copy install command"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-brand" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>

          {/* Action CTAs */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href={cta.primaryCta.href}
              className="inline-flex h-12 items-center gap-2 rounded-xl bg-brand px-6 text-sm font-bold text-[#111111] hover:bg-brand-hover transition-colors shadow-md"
            >
              <span>{cta.primaryCta.label}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>

            <Link
              href={cta.secondaryCta.href}
              className="inline-flex h-12 items-center gap-2 rounded-xl border border-border/40 bg-[#1E1E1E] px-5 text-sm font-medium text-[#F8F8F8] hover:bg-[#2A2A2A] transition-colors"
            >
              <span>{cta.secondaryCta.label}</span>
            </Link>

            <a
              href="https://github.com/jobinn/jobinn"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-12 items-center gap-2 rounded-xl border border-border/40 bg-[#1E1E1E] px-4 text-sm font-medium text-[#F8F8F8] hover:bg-[#2A2A2A] transition-colors"
            >
              <Github className="h-4 w-4" />
              <span>Star on GitHub</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
