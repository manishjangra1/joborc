'use client';

import React, { useState } from 'react';
import { LANDING_CONFIG } from '@/config/landing';
import { CodeBlock } from '@/components/ui/code-block';
import {
  Copy,
  Check,
  Code2,
  CheckCircle2,
  ShieldCheck,
  Terminal,
  Cpu,
  Layers,
  RotateCcw,
  Calendar,
  Sliders,
  Activity,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { SectionBackground } from './section-background';

export function DeveloperExperienceSection() {
  const { sdk } = LANDING_CONFIG;
  const [selectedLanguage, setSelectedLanguage] = useState<string>('typescript');
  const [selectedAction, setSelectedAction] = useState<'enqueue' | 'worker' | 'workflow' | 'schedule'>('enqueue');
  const [copied, setCopied] = useState(false);

  const currentLang =
    sdk.languages.find((l) => l.id === selectedLanguage) || sdk.languages[0];

  const currentSnippet =
    currentLang.snippets[selectedAction] || currentLang.snippets.enqueue;

  const actionTabs: { id: 'enqueue' | 'worker' | 'workflow' | 'schedule'; label: string }[] = [
    { id: 'enqueue', label: '1. Enqueue Job' },
    { id: 'worker', label: '2. Define Worker' },
    { id: 'workflow', label: '3. Multi-Step Pipeline' },
    { id: 'schedule', label: '4. Distributed Cron' },
  ];

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(currentSnippet.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  const joborcCapabilities = [
    { label: 'Durable Queue Partitioning', desc: 'Append-only WAL buffer with zero message drop' },
    { label: 'Worker Lease Coordination', desc: 'Heartbeat liveness & automatic failover stealing' },
    { label: 'Exponential Backoff & Jitter', desc: 'Protects downstream APIs from thundering herds' },
    { label: 'Raft Consensus Scheduling', desc: 'Prevents double-firing cron schedules across cluster' },
    { label: 'Tenant Concurrency Limits', desc: 'Isolates high-volume queues from critical jobs' },
    { label: 'Full Execution Observability', desc: 'Per-job payload snapshots, attempts & streaming logs' },
  ];

  return (
    <SectionBackground className="py-20 sm:py-28 border-b border-border bg-[#080808]">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="mx-auto max-w-3xl text-center mb-14 sm:mb-18 space-y-3">
          <div className="inline-flex items-center gap-2 rounded border border-border bg-surface px-3 py-0.5 text-[11px] font-mono uppercase tracking-widest text-fg-secondary shadow-xs">
            <Code2 className="h-3 w-3 text-brand" />
            <span>DEVELOPER EXPERIENCE</span>
          </div>

          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white font-sans text-balance">
            Write the job. <br className="hidden sm:inline" />
            <span className="text-brand">We handle the execution.</span>
          </h2>
          <p className="text-sm sm:text-base text-neutral-400 leading-relaxed max-w-2xl mx-auto font-sans">
            {sdk.subheading}
          </p>
        </div>

        {/* LARGE CODE TERMINAL EXPERIENCE */}
        <div className="rounded border border-neutral-800 bg-[#0A0A0A] shadow-2xl overflow-hidden text-neutral-100">
          {/* Top Bar: Language tabs & Action buttons */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-neutral-800 bg-[#121212] px-4 sm:px-6 py-3 text-white">
            {/* Language Selector */}
            <div className="flex items-center gap-2.5">
              <span className="text-[11px] font-mono uppercase tracking-wider text-neutral-400 font-bold">
                SDK CLIENT:
              </span>
              <div className="flex bg-[#1C1C1C] rounded p-0.5 border border-neutral-800">
                {sdk.languages.map((lang) => (
                  <button
                    key={lang.id}
                    type="button"
                    onClick={() => setSelectedLanguage(lang.id)}
                    className={cn(
                      'px-3 py-1 rounded text-xs font-mono transition-all cursor-pointer',
                      selectedLanguage === lang.id
                        ? 'bg-brand text-brand-fg font-bold shadow-xs'
                        : 'text-neutral-400 hover:text-white'
                    )}
                  >
                    {lang.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Action / Method selector */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
              {actionTabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSelectedAction(tab.id)}
                  className={cn(
                    'px-3 py-1 rounded text-xs font-mono transition-colors whitespace-nowrap cursor-pointer',
                    selectedAction === tab.id
                      ? 'bg-[#222222] border border-brand/60 text-white font-medium shadow-xs'
                      : 'text-neutral-400 hover:text-white border border-transparent'
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Description Strip & Copy Snippet */}
          <div className="px-4 sm:px-6 py-3 bg-[#0E0E0E] border-b border-neutral-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs font-mono text-white">
            <div className="text-neutral-300">
              <span className="font-bold text-white mr-2">{currentSnippet.title}:</span>
              <span className="text-neutral-400">{currentSnippet.description}</span>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={handleCopyCode}
                className="flex items-center gap-1.5 text-xs font-mono px-3 py-1 rounded border border-neutral-700 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 transition-colors cursor-pointer"
                aria-label="Copy code to clipboard"
              >
                {copied ? (
                  <>
                    <Check className="h-3 w-3 text-success" />
                    <span className="text-success font-bold">Copied snippet</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3 text-neutral-400" />
                    <span>Copy snippet</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Code Viewer */}
          <div className="p-0 bg-[#080808]">
            <CodeBlock
              code={currentSnippet.code}
              language={currentLang.extension}
              filename={`example.${currentLang.extension}`}
              showLineNumbers={true}
              className="border-0 rounded-none shadow-none bg-[#080808] text-xs font-mono"
            />
          </div>
        </div>

        {/* ARCHITECTURAL RELATIONSHIP: YOU WRITE vs JOBORC HANDLES */}
        <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: YOU WRITE (4 Cols) */}
          <div className="lg:col-span-4 rounded border border-neutral-800 bg-[#0C0C0C] p-6 text-neutral-100 flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center justify-between text-xs font-mono pb-3 border-b border-neutral-800">
                <span className="text-[10px] uppercase font-bold tracking-widest text-neutral-500">
                  DEVELOPER SCOPE
                </span>
                <span className="px-2 py-0.5 rounded bg-neutral-800 text-neutral-300 text-[10px] font-bold">
                  YOU WRITE
                </span>
              </div>
              <h3 className="font-sans text-lg font-bold text-white mt-3">
                Pure Business Logic
              </h3>
              <p className="text-xs text-neutral-400 leading-relaxed font-sans mt-1">
                Your application code only needs to define the job payload and the async worker handler function.
              </p>
            </div>

            <div className="space-y-2 pt-2 text-xs font-mono text-neutral-300">
              <div className="flex items-center gap-2 p-2 rounded bg-[#141414] border border-neutral-800/80">
                <CheckCircle2 className="h-3.5 w-3.5 text-brand shrink-0" />
                <span>Payload input schema & validation</span>
              </div>
              <div className="flex items-center gap-2 p-2 rounded bg-[#141414] border border-neutral-800/80">
                <CheckCircle2 className="h-3.5 w-3.5 text-brand shrink-0" />
                <span>Worker handler implementation</span>
              </div>
            </div>
          </div>

          {/* Right: JOBORC HANDLES (8 Cols) */}
          <div className="lg:col-span-8 rounded border border-neutral-800 bg-[#0E0E0E] p-6 text-neutral-100 space-y-4">
            <div className="flex items-center justify-between text-xs font-mono pb-3 border-b border-neutral-800">
              <span className="text-[10px] uppercase font-bold tracking-widest text-neutral-500">
                PLATFORM INFRASTRUCTURE ENGINE
              </span>
              <span className="px-2 py-0.5 rounded bg-brand/15 text-brand border border-brand/30 text-[10px] font-bold">
                JOBORC RUNS AUTOMATICALLY
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {joborcCapabilities.map((cap, i) => (
                <div key={i} className="p-3 rounded border border-neutral-800/80 bg-[#121212] space-y-1">
                  <div className="flex items-center gap-2 text-xs font-bold text-white font-mono">
                    <span className="text-brand">●</span>
                    <span>{cap.label}</span>
                  </div>
                  <p className="text-[11px] text-neutral-400 leading-relaxed font-sans pl-3.5">
                    {cap.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </SectionBackground>
  );
}
