'use client';

import * as React from 'react';
import { useState } from 'react';
import { Dialog } from '@jobinn/ui';
import { Button } from '@/components/ui/button';
import { KeyRound, Copy, Check, Eye, EyeOff, ShieldAlert } from 'lucide-react';

interface ApiKeyRevealModalProps {
  open: boolean;
  plaintextKey: string | null;
  keyName?: string;
  onClose: () => void;
}

export function ApiKeyRevealModal({
  open,
  plaintextKey,
  keyName,
  onClose,
}: ApiKeyRevealModalProps) {
  const [copied, setCopied] = useState(false);
  const [showPlaintext, setShowPlaintext] = useState(true);

  if (!plaintextKey) return null;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(plaintextKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={
        <div className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-brand" />
          <span className="text-sm font-semibold text-fg">
            {keyName ? `API Key Generated — ${keyName}` : 'API Key Generated'}
          </span>
        </div>
      }
      footer={
        <div className="flex items-center justify-between w-full">
          <span className="text-[11px] text-fg-muted font-mono">
            Full key shown once
          </span>
          <Button variant="primary" size="sm" onClick={onClose}>
            Done & Close
          </Button>
        </div>
      }
    >
      <div className="space-y-4 max-w-lg text-xs">
        {/* Warning Callout */}
        <div className="flex items-start gap-2.5 rounded-lg border border-warning/40 bg-warning/10 p-3 text-warning">
          <ShieldAlert className="h-5 w-5 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <span className="font-semibold text-fg">Save your API key securely</span>
            <p className="text-[11px] text-fg-muted leading-relaxed">
              Copy and store this secret in your environment configuration or secrets manager. For security reasons, <strong>you will not be able to view this secret again</strong> after closing this dialog.
            </p>
          </div>
        </div>

        {/* Secret Box */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-fg-muted">
            <span className="font-medium text-fg">Secret API Key</span>
            <button
              type="button"
              onClick={() => setShowPlaintext((v) => !v)}
              className="flex items-center gap-1 text-fg-muted hover:text-fg transition-colors"
            >
              {showPlaintext ? (
                <>
                  <EyeOff className="h-3.5 w-3.5" />
                  <span>Mask</span>
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" />
                  <span>Reveal</span>
                </>
              )}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 overflow-hidden rounded-md border border-border bg-surface-elevated p-2.5 font-mono text-xs text-fg selection:bg-brand/30">
              <span className="break-all select-all">
                {showPlaintext ? plaintextKey : '•'.repeat(Math.min(plaintextKey.length, 48))}
              </span>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleCopy}
              className="h-10 px-3 shrink-0"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500 mr-1.5" />
                  <span className="text-emerald-500 font-medium">Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 mr-1.5 text-fg-muted" />
                  <span>Copy key</span>
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Quick Usage Note */}
        <div className="rounded-md border border-border bg-surface p-3 space-y-1.5">
          <div className="text-[11px] font-medium text-fg">Usage in your application</div>
          <pre className="rounded bg-surface-elevated p-2 font-mono text-[11px] text-fg-secondary overflow-x-auto">
            {`# In your .env file
JOBINN_API_KEY="${plaintextKey}"`}
          </pre>
        </div>
      </div>
    </Dialog>
  );
}
