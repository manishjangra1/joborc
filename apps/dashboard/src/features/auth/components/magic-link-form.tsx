'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { FormField } from './form-field';
import { authApi, ApiError } from '@/lib/api';

export function MagicLinkForm({ onBack }: { onBack: () => void }) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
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

  const redeem = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await authApi.redeemMagicLink(token);
      router.push('/select-workspace');
    } catch (err) {
      setError(err instanceof ApiError ? err.userMessage : 'Invalid or expired token');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      {error && (
        <div className="rounded-[var(--jobinn-radius-sm)] border border-danger/30 bg-danger/5 p-2.5 text-xs text-danger">
          {error}
        </div>
      )}

      {!sent ? (
        <form onSubmit={requestLink} className="space-y-3">
          <FormField
            id="magic-email"
            label="Email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            autoComplete="email"
          />
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Sending…' : 'Email magic link'}
          </Button>
        </form>
      ) : (
        <form onSubmit={redeem} className="space-y-3">
          <p className="text-sm text-fg-secondary">
            If an account exists for <span className="text-fg font-medium">{email}</span>, a link was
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
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Signing in…' : 'Redeem token'}
          </Button>
        </form>
      )}

      <button
        type="button"
        onClick={onBack}
        className="w-full text-center text-sm text-fg-secondary hover:text-fg"
      >
        Back to password sign-in
      </button>
    </div>
  );
}
