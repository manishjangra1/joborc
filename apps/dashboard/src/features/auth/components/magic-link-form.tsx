'use client';

import React, { useState } from 'react';
import { Mail } from 'lucide-react';
import { FormField } from './form-field';
import { AuthAlert } from './auth-alert';
import { AuthSubmitButton } from './auth-submit-button';
import { AUTH_CONFIG } from '@/config/auth';
import { authApi, ApiError } from '@/lib/api';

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
      const status = err instanceof ApiError ? err.status : undefined;
      if (status === 429) {
        setError('Too many requests. Wait a moment and try again.');
      } else {
        setError(err instanceof ApiError ? err.userMessage : 'Failed to send magic link');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-3.5">
      {error ? <AuthAlert tone="danger">{error}</AuthAlert> : null}

      {!sent ? (
        <form onSubmit={requestLink} className="space-y-3.5">
          <FormField
            id="magic-email"
            label={AUTH_CONFIG.login.emailLabel}
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={AUTH_CONFIG.login.emailPlaceholder}
            autoComplete="email"
            disabled={loading}
          />
          <AuthSubmitButton
            state={loading ? 'loading' : 'idle'}
            idleLabel="Send magic link"
            loadingLabel="Sending…"
          />
        </form>
      ) : (
        <AuthAlert tone="info">
          <div className="flex items-start gap-2">
            <Mail className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
            <div className="space-y-2 font-sans text-xs leading-relaxed text-fg-secondary">
              <p>
                Check <span className="font-mono font-medium text-fg">{email}</span> for a
                sign-in link. Open it in this browser to finish signing in.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSent(false);
                  setError(null);
                }}
                className="cursor-pointer font-mono text-[11px] text-fg-muted underline underline-offset-2 hover:text-fg"
              >
                Use a different email
              </button>
            </div>
          </div>
        </AuthAlert>
      )}

      <button
        type="button"
        onClick={onBack}
        className="w-full cursor-pointer pt-1 text-center font-mono text-xs text-fg-muted underline underline-offset-2 transition-colors hover:text-fg"
      >
        ← Back to password sign-in
      </button>
    </div>
  );
}
