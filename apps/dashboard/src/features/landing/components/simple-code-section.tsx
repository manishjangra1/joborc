'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Copy, Check, ArrowRight } from 'lucide-react';
import { LANDING_CONFIG } from '@/config/landing';

export function SimpleCodeSection() {
  const { simpleCode } = LANDING_CONFIG;
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(simpleCode.snippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  return (
    <section className="py-24 sm:py-36 border-b border-border/80 bg-[#080808] text-neutral-100">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8 text-center">
        <div className="max-w-2xl mx-auto space-y-4 mb-12 sm:mb-16">
          <span className="text-[11px] font-mono uppercase tracking-widest text-brand font-bold">
            {simpleCode.eyebrow}
          </span>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white font-sans text-balance">
            {simpleCode.headline}
          </h2>
        </div>

        {/* Minimal 3-line Code Block */}
        <div className="max-w-lg mx-auto rounded border border-neutral-800 bg-[#0F0F0F] p-5 sm:p-6 text-left font-mono text-xs shadow-xl relative">
          <div className="flex items-center justify-between pb-3 border-b border-neutral-800 text-[11px] text-neutral-400">
            <span>example.ts</span>
            <button
              type="button"
              onClick={handleCopy}
              className="flex items-center gap-1 text-[10px] text-neutral-400 hover:text-white px-2 py-0.5 rounded border border-neutral-800 hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3 text-success" />
                  <span className="text-success font-bold">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>

          <pre className="pt-4 text-sm leading-relaxed text-neutral-200 overflow-x-auto">
            <code>{simpleCode.snippet}</code>
          </pre>
        </div>

        <div className="mt-8 space-y-3">
          <p className="font-sans text-xl font-bold text-white">
            {simpleCode.punchline}
          </p>
          <Link
            href="/docs"
            className="inline-flex items-center gap-1 text-xs font-mono text-brand hover:underline"
          >
            <span>Read the SDK documentation</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}
