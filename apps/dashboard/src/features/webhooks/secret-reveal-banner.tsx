'use client';

import * as React from 'react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ShieldCheck, Copy, Check, X, KeyRound, Eye, EyeOff } from 'lucide-react';

interface SecretRevealBannerProps {
  secret: string;
  onDismiss: () => void;
  title?: string;
  description?: string;
}

export function SecretRevealBanner({
  secret,
  onDismiss,
  title = 'Webhook signing secret generated',
  description = "Copy your secret now. For security purposes, it will never be displayed in plaintext again.",
}: SecretRevealBannerProps) {
  const [copied, setCopied] = useState(false);
  const [revealed, setRevealed] = useState(true);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(secret);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
    }
  };

  return (
    <div className="relative rounded-lg border border-brand/40 bg-brand/5 p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="rounded-md bg-brand/10 p-2 text-brand">
            <KeyRound className="h-5 w-5" />
          </div>

          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-fg tracking-tight">{title}</h3>
            <p className="text-xs text-fg-muted leading-relaxed">{description}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          className="rounded p-1 text-fg-muted hover:bg-surface-elevated hover:text-fg transition-colors"
          title="Dismiss notification"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Secret Display and Copy Bar */}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[260px] flex items-center rounded-md border border-border bg-surface-elevated px-3 py-2 font-mono text-xs text-fg">
          <span className="truncate select-all">
            {revealed ? secret : 'whsec_' + '•'.repeat(Math.max(10, secret.length - 6))}
          </span>
          <button
            type="button"
            onClick={() => setRevealed((prev) => !prev)}
            className="ml-2 text-fg-muted hover:text-fg p-0.5"
            title={revealed ? 'Mask secret' : 'Reveal secret'}
          >
            {revealed ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          </button>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={handleCopy}
          className="h-8 gap-1.5 px-3 text-xs"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-success" />
              <span>Copied to clipboard</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>Copy secret</span>
            </>
          )}
        </Button>

        <Button
          variant="ghost"
          size="sm"
          onClick={onDismiss}
          className="h-8 px-3 text-xs text-fg-muted hover:text-fg"
        >
          I have saved my secret
        </Button>
      </div>
    </div>
  );
}
