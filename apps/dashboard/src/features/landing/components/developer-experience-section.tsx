'use client';

import React, { useState } from 'react';
import { LANDING_CONFIG } from '@/config/landing';
import { CodeBlock } from '@/components/ui/code-block';
import { cn } from '@/lib/utils';
import { SectionBackground } from './section-background';
import { TechnicalCardFrame } from './technical-card-frame';

export function DeveloperExperienceSection() {
  const { sdk } = LANDING_CONFIG;
  const [selectedLanguage, setSelectedLanguage] = useState<string>('typescript');
  const [selectedAction, setSelectedAction] = useState<'enqueue' | 'worker' | 'workflow' | 'schedule'>('enqueue');

  const currentLang =
    sdk.languages.find((l) => l.id === selectedLanguage) || sdk.languages[0];

  const currentSnippet =
    currentLang.snippets[selectedAction] || currentLang.snippets.enqueue;

  const actionTabs: { id: 'enqueue' | 'worker' | 'workflow' | 'schedule'; label: string }[] = [
    { id: 'enqueue', label: '1. Enqueue Job' },
    { id: 'worker', label: '2. Define Worker' },
    { id: 'workflow', label: '3. Multi-Step DAG' },
    { id: 'schedule', label: '4. Cron Schedule' },
  ];

  return (
    <SectionBackground
      variant="terminal"
      className="py-16 sm:py-24 border-b border-border bg-surface-elevated/70 dark:bg-[#080808]"
    >
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="max-w-3xl mb-12 sm:mb-16">
          <div className="inline-flex items-center gap-1.5 rounded border border-border bg-surface px-2.5 py-0.5 text-[11px] font-mono uppercase tracking-widest text-fg-secondary mb-3 shadow-2xs">
            <span className="text-brand font-bold text-[10px]">●</span>
            <span>DEVELOPER EXPERIENCE</span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-fg sm:text-3xl lg:text-4xl">
            {sdk.headline}
          </h2>
          <p className="mt-2 text-sm sm:text-base text-fg-secondary leading-relaxed">
            {sdk.subheading}
          </p>
        </div>

        {/* Code Showcase Terminal Window with framing */}
        <TechnicalCardFrame
          headerTag="SDK // CLIENT"
          ambientGlow={true}
          cornerMarkers={true}
        >
          <div className="rounded border border-neutral-900 dark:border-neutral-700 bg-white dark:bg-[#0A0A0A] shadow-sm overflow-hidden">
          {/* Top Bar: Language tabs & Action buttons */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-neutral-800 bg-[#0A0A0A] dark:bg-[#141414] px-4 py-3 text-white">
            {/* Language Selector */}
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono uppercase tracking-wider text-neutral-400">
                SDK:
              </span>
              <div className="flex bg-[#1A1A1A] rounded p-0.5 border border-[#333333]">
                {sdk.languages.map((lang) => (
                  <button
                    key={lang.id}
                    type="button"
                    onClick={() => setSelectedLanguage(lang.id)}
                    className={cn(
                      'px-2.5 py-1 rounded text-xs font-mono transition-colors cursor-pointer',
                      selectedLanguage === lang.id
                        ? 'bg-white text-black font-bold shadow-xs'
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
                    'px-2.5 py-1 rounded text-xs font-mono transition-colors whitespace-nowrap cursor-pointer',
                    selectedAction === tab.id
                      ? 'bg-[#222222] border border-brand/50 text-white font-medium shadow-xs'
                      : 'text-neutral-400 hover:text-white border border-transparent'
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Description Strip */}
          <div className="px-4 py-2.5 bg-[#0A0A0A] dark:bg-[#0D0D0D] border-b border-neutral-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs font-mono text-white">
            <div className="text-neutral-300">
              <span className="font-semibold text-white mr-2">{currentSnippet.title}:</span>
              <span>{currentSnippet.description}</span>
            </div>
            <div className="text-[11px] text-neutral-500 font-mono shrink-0">
              Zero native dependencies
            </div>
          </div>

          {/* Code Content */}
          <div className="p-0">
            <CodeBlock
              code={currentSnippet.code}
              language={currentLang.extension}
              filename={`example.${currentLang.extension}`}
              showLineNumbers={true}
              className="border-0 rounded-none shadow-none"
            />
          </div>
        </div>
      </TechnicalCardFrame>
      </div>
    </SectionBackground>
  );
}
