'use client';

import * as React from 'react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { CopyButton } from '@/components/ui/copy-button';
import { KeyRound, Eye, EyeOff, X } from 'lucide-react';

export interface SecretRevealBannerProps {
  secret: string;
  keyName?: string;
  title?: string;
  description?: string;
  envHintPrefix?: string;
  dismissLabel?: string;
  onDismiss: () => void;
}

/**
 * Show-once secret reveal. Parent MUST clear secret from React state on dismiss
 * (e.g. setRevealedSecret(null)). Never persists to storage/URL/logs.
 */
export function SecretRevealBanner({
  secret,
  keyName,
  title = 'Secret generated successfully',
  description = 'Save this secret now. It will never be displayed in plaintext again.',
  envHintPrefix = 'JOBORC_API_KEY',
  dismissLabel = 'I have saved my secret',
  onDismiss,
}: SecretRevealBannerProps) {
  const [showSecret, setShowSecret] = useState(true);

  return (
    <div className="relative overflow-hidden rounded-lg border border-brand/40 bg-surface text-fg shadow-sm">
      <div className="h-1 w-full bg-brand" />
      <div className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <div className="mt-0.5 shrink-0 rounded-md bg-brand/10 p-1.5 text-brand">
              <KeyRound className="h-4 w-4" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-semibold tracking-tight text-fg">{title}</h3>
                {keyName ? (
                  <span className="rounded bg-brand/10 px-2 py-0.5 font-mono text-xs font-medium text-brand">
                    {keyName}
                  </span>
                ) : null}
              </div>
              <p className="mt-0.5 text-xs leading-relaxed text-fg-muted">{description}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            className="shrink-0 rounded p-1 text-fg-muted transition-colors hover:bg-surface-elevated hover:text-fg"
            aria-label="Dismiss secret banner"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
          <div className="relative flex min-w-0 flex-1 items-center rounded-md border border-border bg-surface-elevated px-3 py-2">
            <span className="flex-1 break-all font-mono text-xs text-fg select-all">
              {showSecret ? secret : '•'.repeat(Math.min(secret.length, 48))}
            </span>
            <button
              type="button"
              onClick={() => setShowSecret((v) => !v)}
              className="ml-2 shrink-0 p-1 text-fg-muted transition-colors hover:text-fg"
              title={showSecret ? 'Mask secret' : 'Reveal secret'}
              aria-label={showSecret ? 'Mask secret' : 'Reveal secret'}
            >
              {showSecret ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            </button>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <CopyButton value={secret} label="Copy" className="h-9 px-3.5" />
            <Button type="button" variant="outline" size="sm" onClick={onDismiss} className="h-9 px-3 text-xs font-mono">
              {dismissLabel}
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded border border-border/60 bg-surface-elevated/40 px-2.5 py-1.5 font-mono text-[11px] text-fg-muted">
          <span className="text-fg-secondary">.env:</span>
          <span className="truncate">{`export ${envHintPrefix}='${showSecret ? secret : '••••••••'}'`}</span>
          <CopyButton
            value={`export ${envHintPrefix}='${secret}'`}
            label="Copy env"
            className="ml-auto h-7 px-2 text-[10px]"
          />
        </div>
      </div>
    </div>
  );
}
