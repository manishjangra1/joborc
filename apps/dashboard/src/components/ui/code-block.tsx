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
      // Clipboard unavailable
    }
  };

  const lines = code.trimEnd().replace(/^\n/, '').split('\n');
  const langLabel =
    language === 'typescript' || language === 'ts'
      ? 'TS'
      : language === 'javascript' || language === 'js'
        ? 'JS'
        : language === 'text'
          ? 'TXT'
          : language.toUpperCase();

  return (
    <div
      className={cn(
        'my-4 overflow-hidden border border-execution-border bg-execution-surface font-mono text-execution-surface-fg',
        className,
      )}
    >
      <div className="flex h-10 items-center justify-between gap-3 border-b border-execution-border bg-execution-surface-elevated px-4 text-xs">
        <span className="min-w-0 truncate text-execution-surface-muted">
          {filename || `example.${language === 'typescript' || language === 'ts' ? 'ts' : language}`}
        </span>
        <div className="flex shrink-0 items-center gap-3">
          <span className="font-mono text-[10px] uppercase tracking-wider text-execution-surface-muted">
            {langLabel}
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 px-1.5 text-xs font-medium text-execution-surface-muted transition-colors hover:text-execution-surface-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
            aria-label={copied ? 'Copied' : 'Copy code to clipboard'}
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                <span className="text-success">Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      </div>

      <pre className="overflow-x-auto p-4 text-[13px] leading-6 sm:text-sm">
        <code className="block font-mono text-execution-surface-fg">
          {showLineNumbers ? (
            <table className="w-full border-collapse">
              <tbody>
                {lines.map((line, idx) => (
                  <tr key={idx}>
                    <td
                      aria-hidden="true"
                      className="select-none pr-4 text-right align-top font-mono text-execution-surface-muted"
                    >
                      {idx + 1}
                    </td>
                    <td className="w-full whitespace-pre align-top">{line || ' '}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            lines.map((line, idx) => (
              <div key={idx} className="whitespace-pre">
                {line || ' '}
              </div>
            ))
          )}
        </code>
      </pre>
    </div>
  );
}
