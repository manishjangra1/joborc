'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, Loader2 } from 'lucide-react';
import { FormField } from './form-field';
import { authApi, ApiError } from '@/lib/api';
import { verifyTotpLoginAction } from '../actions';
import { cn } from '@/lib/utils';

export function MagicLinkForm({ onBack }: { onBack: () => void }) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [pendingTotpToken, setPendingTotpToken] = useState<string | null>(null);
  const [totpCode, setTotpCode] = useState('');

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

  const redeem = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await authApi.redeemMagicLink(token);
      if (res.requiresTotp && res.pendingToken) {
        setPendingTotpToken(res.pendingToken);
        setLoading(false);
        return;
      }
      router.push('/select-workspace');
    } catch (err) {
      setError(err instanceof ApiError ? err.userMessage : 'Invalid or expired token');
      setLoading(false);
    }
  };

  const verifyTotp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingTotpToken || totpCode.trim().length < 6) {
      setError('Enter a valid authenticator or recovery code.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await verifyTotpLoginAction(pendingTotpToken, totpCode.trim());
      if (res.success) {
        router.push('/select-workspace');
      } else {
        setError(res.message || 'Invalid code');
        setLoading(false);
      }
    } catch {
      setError('An unexpected error occurred. Please try again.');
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

      {pendingTotpToken ? (
        <form onSubmit={verifyTotp} className="space-y-3" noValidate>
          <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed font-sans">
            Enter the 6-digit code from your authenticator app, or a recovery code.
          </p>
          <FormField
            id="magic-totp-code"
            label="Authentication code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            required
            value={totpCode}
            onChange={(e) => setTotpCode(e.target.value)}
            placeholder="123456"
          />
          <button
            type="submit"
            disabled={loading || totpCode.trim().length < 6}
            className={cn(
              'w-full h-9 mt-1 rounded font-mono font-semibold text-xs transition-all cursor-pointer flex items-center justify-center gap-2 shadow-xs select-none',
              'bg-brand text-brand-fg font-semibold hover:bg-brand-hover active:bg-brand-active shadow-sm active:scale-[0.99]',
              'disabled:pointer-events-none disabled:opacity-60'
            )}
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Verifying…</span>
              </span>
            ) : (
              'Verify and continue'
            )}
          </button>
        </form>
      ) : !sent ? (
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
              'disabled:pointer-events-none disabled:opacity-60'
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
        <form onSubmit={redeem} className="space-y-3">
          <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed font-sans">
            If an account exists for <span className="text-neutral-900 dark:text-white font-medium font-mono">{email}</span>, a link was
            sent. Paste the token from the email to continue.
          </p>
          <FormField
            id="magic-token"
            label="Magic link token"
            required
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="Paste token"
            autoComplete="one-time-code"
          />
          <button
            type="submit"
            disabled={loading}
            className={cn(
              'w-full h-9 mt-1 rounded font-mono font-semibold text-xs transition-all cursor-pointer flex items-center justify-center gap-2 shadow-xs select-none',
              'bg-brand text-brand-fg font-semibold hover:bg-brand-hover active:bg-brand-active shadow-sm active:scale-[0.99]',
              'disabled:pointer-events-none disabled:opacity-60'
            )}
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Signing in…</span>
              </span>
            ) : (
              'Redeem token'
            )}
          </button>
        </form>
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
