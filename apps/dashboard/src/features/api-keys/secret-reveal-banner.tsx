'use client';

import * as React from 'react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { KeyRound, Copy, Check, Eye, EyeOff, ShieldAlert, X } from 'lucide-react';

interface SecretRevealBannerProps {
  secret: string;
  keyName?: string;
  title?: string;
  description?: string;
  onDismiss: () => void;
}

export function SecretRevealBanner({
  secret,
  keyName,
  title = 'API key generated successfully',
  description = 'Save your API key secret now. For security purposes, it will never be displayed in plaintext again.',
  onDismiss,
}: SecretRevealBannerProps) {
  const [copied, setCopied] = useState(false);
  const [showSecret, setShowSecret] = useState(true);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(secret);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="relative overflow-hidden rounded-lg border border-brand/40 bg-surface text-fg shadow-sm">
      {/* Accent top stripe */}
      <div className="h-1 w-full bg-brand" />

      <div className="p-4 space-y-3">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <div className="rounded-md bg-brand/10 p-1.5 text-brand shrink-0 mt-0.5">
              <KeyRound className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-semibold tracking-tight text-fg">{title}</h3>
                {keyName && (
                  <span className="font-mono text-xs text-brand font-medium bg-brand/10 px-2 py-0.5 rounded">
                    {keyName}
                  </span>
                )}
              </div>
              <p className="text-xs text-fg-muted mt-0.5 leading-relaxed">{description}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onDismiss}
            className="rounded p-1 text-fg-muted hover:bg-surface-elevated hover:text-fg transition-colors shrink-0"
            aria-label="Dismiss banner"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Secret Display and Controls */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <div className="relative flex-1 flex items-center min-w-0 rounded-md border border-border bg-surface-elevated px-3 py-2">
            <span className="font-mono text-xs text-fg break-all select-all flex-1">
              {showSecret ? secret : '•'.repeat(Math.min(secret.length, 48))}
            </span>

            <button
              type="button"
              onClick={() => setShowSecret((v) => !v)}
              className="ml-2 p-1 text-fg-muted hover:text-fg transition-colors shrink-0"
              title={showSecret ? 'Mask secret' : 'Reveal secret'}
            >
              {showSecret ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={handleCopy}
              className="h-9 gap-1.5 px-3.5 text-xs font-medium"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-white" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy key</span>
                </>
              )}
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onDismiss}
              className="h-9 px-3 text-xs font-mono"
            >
              I have saved my key
            </Button>
          </div>
        </div>

        {/* Quick Env hint */}
        <div className="flex items-center gap-2 text-[11px] text-fg-muted font-mono bg-surface-elevated/40 px-2.5 py-1.5 rounded border border-border/60">
          <span className="text-fg-secondary">.env:</span>
          <span className="truncate">{`JOBINN_API_KEY="${showSecret ? secret : '••••••••'}"`}</span>
        </div>
      </div>
    </div>
  );
}
