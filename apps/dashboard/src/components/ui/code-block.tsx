'use client';

import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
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
        'group relative overflow-hidden bg-white text-neutral-900 dark:bg-[#0A0A0A] dark:text-[#FAFAF8] font-mono',
        className
      )}
    >
      {/* Code Header Bar */}
      <div className="flex h-10 items-center justify-between border-b border-neutral-200 bg-neutral-50 px-4 text-xs text-neutral-600 dark:border-neutral-800 dark:bg-[#141414] dark:text-neutral-400">
        <div className="flex items-center gap-2">
          <span className="text-brand font-mono text-xs font-bold">&gt;_</span>
          <span className="font-semibold text-neutral-900 dark:text-white">
            {filename || `example.${language}`}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="uppercase text-[11px] font-mono text-neutral-500 dark:text-neutral-400">
            {language === 'typescript' ? 'TS' : language.toUpperCase()}
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className="flex items-center gap-1.5 rounded px-2 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-200 dark:text-neutral-300 dark:hover:bg-neutral-800 transition-colors border border-transparent hover:border-neutral-300 dark:hover:border-neutral-700 cursor-pointer"
            aria-label="Copy code to clipboard"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-success" />
                <span className="text-success">Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-neutral-500 dark:text-neutral-400" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Code Area */}
      <div className="overflow-x-auto p-4 text-xs leading-relaxed sm:text-sm bg-white dark:bg-[#0A0A0A]">
        <pre className="flex">
          {showLineNumbers && (
            <div
              aria-hidden="true"
              className="mr-5 flex select-none flex-col text-right font-mono text-neutral-400 dark:text-neutral-600"
            >
              {lines.map((_, i) => (
                <span key={i} className="px-1">
                  {i + 1}
                </span>
              ))}
            </div>
          )}
          <code className="flex-1 font-mono text-neutral-900 dark:text-neutral-100">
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
