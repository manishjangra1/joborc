'use client';

import React, { useState } from 'react';
import { AlertCircle, Loader2, Mail } from 'lucide-react';
import { FormField } from './form-field';
import { authApi, ApiError } from '@/lib/api';
import { cn } from '@/lib/utils';

/**
 * Request a magic-link email. Redemption happens on /magic-link?token=… (from the email URL).
 */
export function MagicLinkForm({ onBack }: { onBack: () => void }) {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const requestLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await authApi.magicLink(email);
      setSent(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.userMessage : 'Failed to send magic link');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-3">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-1.5 rounded border border-danger/40 bg-danger/10 p-2.5 text-xs font-mono text-danger animate-in fade-in duration-150"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {!sent ? (
        <form onSubmit={requestLink} className="space-y-3">
          <FormField
            id="magic-email"
            label="Work email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            autoComplete="email"
          />
          <button
            type="submit"
            disabled={loading}
            className={cn(
              'w-full h-9 mt-1 rounded font-mono font-semibold text-xs transition-all cursor-pointer flex items-center justify-center gap-2 shadow-xs select-none',
              'bg-brand text-brand-fg font-semibold hover:bg-brand-hover active:bg-brand-active shadow-sm active:scale-[0.99]',
              'disabled:pointer-events-none disabled:opacity-60',
            )}
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Sending link…</span>
              </span>
            ) : (
              'Email magic link'
            )}
          </button>
        </form>
      ) : (
        <div className="space-y-3 rounded border border-border bg-surface-elevated/50 p-3">
          <div className="flex items-start gap-2 text-xs text-fg-secondary">
            <Mail className="h-4 w-4 shrink-0 mt-0.5 text-brand" />
            <p className="leading-relaxed font-sans">
              Check <span className="font-mono font-medium text-fg">{email}</span> for a sign-in
              link. Open it in this browser to finish signing in — no token paste needed.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setSent(false);
              setError(null);
            }}
            className="text-xs font-mono text-neutral-500 hover:text-neutral-900 dark:hover:text-white underline underline-offset-2"
          >
            Use a different email
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={onBack}
        className="w-full text-center text-xs font-mono text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white underline underline-offset-2 transition-colors cursor-pointer pt-1"
      >
        ← Back to password sign-in
      </button>
    </div>
  );
}
