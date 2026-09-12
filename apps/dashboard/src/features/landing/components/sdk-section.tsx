'use client';

import React, { useState } from 'react';
import { LANDING_CONFIG } from '@/config/landing';
import { SectionContainer } from '@/components/ui/section-container';
import { CodeBlock } from '@/components/ui/code-block';
import { cn } from '@/lib/utils';

import { Card } from '@/components/ui/card';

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
      <Card variant="inverted" padding="lg" className="mx-auto max-w-5xl">
        {/* Top bar: Language selector & Feature Tabs */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-border/40">
          {/* Language Selector */}
          <div className="flex items-center gap-3">
            <span className="text-xs font-mono text-fg-muted uppercase tracking-wider">
              LANGUAGE:
            </span>
            <div className="flex bg-surface-elevated/40 rounded-md p-1 border border-border/40">
              {sdk.languages.map((lang) => (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() => setSelectedLanguage(lang.id)}
                  className={cn(
                    'px-3 py-1 rounded text-xs font-mono transition-all cursor-pointer',
                    selectedLanguage === lang.id
                      ? 'bg-fg text-surface font-semibold shadow-sm'
                      : 'text-fg-secondary hover:text-fg'
                  )}
                >
                  {lang.name}
                </button>
              ))}
            </div>
          </div>

          {/* Feature snippet buttons */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0">
            {snippetTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedSnippet(tab.id)}
                className={cn(
                  'px-3 py-1 rounded text-xs font-mono transition-all whitespace-nowrap cursor-pointer',
                  selectedSnippet === tab.id
                    ? 'border border-border-strong bg-surface-elevated text-fg font-medium'
                    : 'text-fg-muted hover:text-fg border border-transparent'
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Snippet Description bar */}
        <div className="my-4 flex items-center justify-between text-xs font-mono">
          <p className="text-fg-secondary text-xs">{currentSnippet.description}</p>
          <span className="text-[11px] text-fg-muted font-mono tracking-wider uppercase hidden sm:inline">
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
      </Card>
    </SectionContainer>
  );
}
