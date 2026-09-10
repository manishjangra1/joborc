'use client';

import React, { useState } from 'react';
import { LANDING_CONFIG } from '@/config/landing';
import { SectionContainer } from '@/components/ui/section-container';
import { CodeBlock } from '@/components/ui/code-block';
import { cn } from '@/lib/utils';

export function SdkSection() {
  const { sdk } = LANDING_CONFIG;
  const [selectedLanguage, setSelectedLanguage] = useState('typescript');
  const [selectedSnippet, setSelectedSnippet] = useState('enqueue');

  const currentLang =
    sdk.languages.find((l) => l.id === selectedLanguage) || sdk.languages[0];

  const currentSnippet =
    currentLang.snippets[selectedSnippet] || currentLang.snippets.enqueue;

  const snippetTabs = [
    { id: 'enqueue', label: 'enqueue()' },
    { id: 'workflow', label: 'workflow()' },
    { id: 'schedule', label: 'schedule()' },
    { id: 'delay', label: 'delay()' },
    { id: 'retry', label: 'retry()' },
  ];

  return (
    <SectionContainer
      id="sdk"
      eyebrow="DEVELOPER EXPERIENCE"
      title={sdk.headline}
      subtitle={sdk.subheading}
      className="bg-bg"
    >
      <div className="mx-auto max-w-5xl rounded-2xl border border-border bg-[#111111] p-5 sm:p-7 shadow-card text-[#F8F8F8]">
        {/* Top bar: Language selector & Feature Tabs */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-border/20">
          {/* Language Selector */}
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono text-[#9AA0A6] uppercase tracking-wider mr-1">
              Language:
            </span>
            <div className="flex bg-[#1E1E1E] rounded-[6px] p-0.5 border border-border/20">
              {sdk.languages.map((lang) => (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() => setSelectedLanguage(lang.id)}
                  className={cn(
                    'px-2.5 py-1 rounded-[4px] text-xs font-mono transition-colors cursor-pointer',
                    selectedLanguage === lang.id
                      ? 'bg-fg text-surface font-medium'
                      : 'text-[#9AA0A6] hover:text-[#F8F8F8]'
                  )}
                >
                  {lang.name}
                </button>
              ))}
            </div>
          </div>

          {/* Feature snippet buttons */}
          <div className="flex items-center gap-1 overflow-x-auto pb-1 md:pb-0">
            {snippetTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedSnippet(tab.id)}
                className={cn(
                  'px-2.5 py-1 rounded-[4px] text-xs font-mono transition-colors whitespace-nowrap cursor-pointer',
                  selectedSnippet === tab.id
                    ? 'bg-[#2A2A2A] text-[#F8F8F8] border border-border/40 font-medium'
                    : 'text-[#9AA0A6] hover:text-[#F8F8F8]'
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Snippet Description bar */}
        <div className="my-3 flex items-center justify-between text-xs font-mono">
          <div>
            <span className="text-fg font-medium">{currentSnippet.title}</span>
            <p className="text-[#9AA0A6] text-[11px] mt-0.5">{currentSnippet.description}</p>
          </div>
          <span className="text-[10px] text-[#5F6368] font-mono hidden sm:inline">
            ZERO DEPENDENCIES
          </span>
        </div>

        {/* Code Block */}
        <CodeBlock
          code={currentSnippet.code}
          language={currentLang.extension}
          filename={`jobs.${currentLang.extension}`}
          showLineNumbers={true}
        />
      </div>
    </SectionContainer>
  );
}
