'use client';

import React, { useState } from 'react';
import { Check, Copy, Terminal } from 'lucide-react';
import { cn } from '@/lib/utils';

interface CodeBlockProps {
  code: string;
  language?: string;
  filename?: string;
  className?: string;
  showLineNumbers?: boolean;
}

export function CodeBlock({
  code,
  language = 'typescript',
  filename,
  className,
  showLineNumbers = true,
}: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  const lines = code.trim().split('\n');

  return (
    <div
      className={cn(
        'group relative overflow-hidden rounded-[var(--jobinn-radius-sm)] border border-border bg-surface text-fg font-mono shadow-sm',
        className
      )}
    >
      {/* Code Header Bar */}
      <div className="flex h-10 items-center justify-between border-b border-border bg-surface-elevated px-4 text-xs text-fg-secondary">
        <div className="flex items-center gap-2">
          <span className="text-fg-muted font-mono text-xs">&gt;_</span>
          <span className="font-medium text-fg">
            {filename || `example.${language}`}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="uppercase text-[11px] font-mono text-fg-muted">
            {language === 'typescript' ? 'TS' : language.toUpperCase()}
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className="flex items-center gap-1.5 rounded px-2 py-1 text-xs font-medium text-fg hover:bg-surface transition-colors border border-transparent hover:border-border cursor-pointer"
            aria-label="Copy code to clipboard"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-fg" />
                <span className="text-fg">Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-fg-secondary" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Code Area */}
      <div className="overflow-x-auto p-4 text-xs leading-relaxed sm:text-sm bg-surface">
        <pre className="flex">
          {showLineNumbers && (
            <div
              aria-hidden="true"
              className="mr-5 flex select-none flex-col text-right font-mono text-fg-muted/60"
            >
              {lines.map((_, i) => (
                <span key={i} className="px-1">
                  {i + 1}
                </span>
              ))}
            </div>
          )}
          <code className="flex-1 font-mono text-fg">
            {lines.map((line, idx) => (
              <div key={idx} className="whitespace-pre">
                {line}
              </div>
            ))}
          </code>
        </pre>
      </div>
    </div>
  );
}
