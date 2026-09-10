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
        'group relative overflow-hidden rounded-xl border border-border bg-[#111111] text-[#F8F8F8] shadow-card font-mono',
        className
      )}
    >
      {/* Code Header Bar */}
      <div className="flex h-10 items-center justify-between border-b border-border/20 bg-[#161616] px-4 text-xs text-[#9AA0A6]">
        <div className="flex items-center gap-2">
          <Terminal className="h-3.5 w-3.5 text-brand" />
          <span className="font-medium text-[#D1D5DB]">
            {filename || `example.${language}`}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="uppercase text-[10px] tracking-wider text-[#9AA0A6]">{language}</span>
          <button
            type="button"
            onClick={handleCopy}
            className="flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-[#F8F8F8] hover:bg-[#222222] transition-colors focus:outline-none focus:ring-1 focus:ring-brand"
            aria-label="Copy code to clipboard"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-brand" />
                <span className="text-brand">Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Code Area */}
      <div className="overflow-x-auto p-4 text-xs leading-relaxed sm:text-sm">
        <pre className="flex">
          {showLineNumbers && (
            <div
              aria-hidden="true"
              className="mr-4 flex select-none flex-col text-right font-mono text-[#5F6368]"
            >
              {lines.map((_, i) => (
                <span key={i} className="px-1">
                  {i + 1}
                </span>
              ))}
            </div>
          )}
          <code className="flex-1 font-mono text-[#E5E7EB]">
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
