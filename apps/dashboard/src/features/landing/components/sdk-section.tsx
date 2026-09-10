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
      <div className="mx-auto max-w-5xl rounded-[var(--jobinn-radius-sm)] border border-border bg-fg p-5 sm:p-7 shadow-card text-fg-inverse">
        {/* Top bar: Language selector & Feature Tabs */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-border/20">
          {/* Language Selector */}
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono text-fg-inverse/60 uppercase tracking-wider mr-1">
              Language:
            </span>
            <div className="flex bg-fg rounded-[6px] p-0.5 border border-border/20">
              {sdk.languages.map((lang) => (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() => setSelectedLanguage(lang.id)}
                  className={cn(
                    'px-2.5 py-1 rounded-[4px] text-xs font-mono transition-colors cursor-pointer',
                    selectedLanguage === lang.id
                      ? 'bg-fg text-surface font-medium'
                      : 'text-fg-inverse/60 hover:text-fg-inverse'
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
                    ? 'bg-fg text-fg-inverse border border-border/40 font-medium'
                    : 'text-fg-inverse/60 hover:text-fg-inverse'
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
            <p className="text-fg-inverse/60 text-[11px] mt-0.5">{currentSnippet.description}</p>
          </div>
          <span className="text-[10px] text-fg-inverse/40 font-mono hidden sm:inline">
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
