'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Copy, Check, ArrowRight, Play, Terminal, Code2 } from 'lucide-react';
import { LANDING_CONFIG } from '@/config/landing';
import { cn } from '@/lib/utils';
import { SectionBackground } from './section-background';
import { NarrativeSpineNode, NarrativeSpineLine } from './narrative-spine';

export function SimpleCodeSection() {
  const { simpleCode } = LANDING_CONFIG;
  const [copied, setCopied] = useState(false);
  const [isExecuted, setIsExecuted] = useState(false);

  // Automatic subtle execution pulse
  useEffect(() => {
    const interval = setInterval(() => {
      setIsExecuted(true);
      setTimeout(() => {
        setIsExecuted(false);
      }, 3400);
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(simpleCode.snippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  const handleManualRun = () => {
    setIsExecuted(true);
  };

  return (
    <section className="py-20 sm:py-28 border-b border-neutral-800/80 bg-[#080C15] text-neutral-100">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8 text-center">
        {/* Narrative Milestone Node */}
        <div className="flex justify-center mb-8">
          <NarrativeSpineNode
            icon={Code2}
            label="06 / TYPE-SAFE SDK"
            sublabel="One-line background execution in TypeScript, Python, or Go"
            active={isExecuted}
            completed={true}
          />
        </div>

        <div className="max-w-2xl mx-auto space-y-4 mb-12 sm:mb-16">
          <span className="text-[11px] font-mono uppercase tracking-widest text-brand font-bold">
            {simpleCode.eyebrow}
          </span>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white font-sans text-balance">
            {simpleCode.headline}
          </h2>
        </div>

        {/* Minimal Living Terminal / Editor */}
        <div className="max-w-lg mx-auto rounded-xl border border-neutral-800 bg-[#0B0F19] shadow-[0_0_50px_rgba(0,0,0,0.8)] text-left font-mono text-xs overflow-hidden">
          {/* Top Bar */}
          <div className="flex items-center justify-between px-4 py-2.5 bg-[#121624] border-b border-neutral-800 text-[11px] text-neutral-400">
            <div className="flex items-center gap-2">
              <Terminal className="h-3.5 w-3.5 text-neutral-500" />
              <span className="text-white font-bold">index.ts</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleManualRun}
                className="flex items-center gap-1 text-[10px] font-bold text-brand hover:text-white px-2.5 py-1 rounded bg-brand/10 border border-brand/30 transition-colors cursor-pointer"
              >
                <Play className="h-2.5 w-2.5" />
                <span>Run</span>
              </button>

              <button
                type="button"
                onClick={handleCopy}
                className="flex items-center gap-1 text-[10px] text-neutral-400 hover:text-white px-2 py-1 rounded border border-neutral-800 hover:bg-neutral-800 transition-colors cursor-pointer"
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
          </div>

          {/* Code Body */}
          <div className="p-5 bg-[#080C14]">
            <pre className="text-sm leading-relaxed text-neutral-200">
              <code>{simpleCode.snippet}</code>
            </pre>
          </div>

          {/* Execution Response Stream */}
          <div className="px-5 py-3.5 bg-[#0E1320] border-t border-neutral-800/80 text-[11px] space-y-1">
            <div className="flex items-center justify-between text-neutral-500 text-[10px] uppercase font-bold">
              <span>CLI OUTPUT</span>
              <span className={isExecuted ? 'text-success font-bold' : 'text-neutral-600'}>
                {isExecuted ? '● 201 Created' : 'Ready'}
              </span>
            </div>

            {isExecuted ? (
              <div className="text-success font-medium flex items-center gap-1.5 animate-in fade-in duration-200">
                <Check className="h-3.5 w-3.5" />
                <span>Job enqueued: <code className="text-white font-bold">job_88a910</code> • queue: notifications</span>
              </div>
            ) : (
              <div className="text-neutral-500">
                <span>{`// Awaiting execution trigger...`}</span>
              </div>
            )}
          </div>
        </div>

        <div className="mt-8 space-y-3">
          <p className="font-sans text-2xl font-bold text-white tracking-tight">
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

        {/* Narrative Spine Down-Connector */}
        <div className="flex justify-center mt-12">
          <NarrativeSpineLine height="h-16" pulse={true} />
        </div>
      </div>
    </section>
  );
}
