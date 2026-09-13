'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { authApi, ApiError } from '@/lib/api';
import { verifyTotpLoginAction } from '@/features/auth/actions';
import { FormField } from '@/features/auth/components/form-field';
import { Button } from '@/components/ui/button';

function MagicLinkRedeemContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'totp' | 'error'>('idle');
  const [message, setMessage] = useState<string | null>(null);
  const [pendingTotpToken, setPendingTotpToken] = useState<string | null>(null);
  const [totpCode, setTotpCode] = useState('');
  const [totpLoading, setTotpLoading] = useState(false);

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('Missing magic link token. Request a new link from the sign-in page.');
      return;
    }

    let cancelled = false;
    const run = async () => {
      setStatus('loading');
      try {
        const res = await authApi.redeemMagicLink(token);
        if (cancelled) return;
        if (res.requiresTotp && res.pendingToken) {
          setPendingTotpToken(res.pendingToken);
          setStatus('totp');
          return;
        }
        setStatus('success');
        setMessage('Signed in. Redirecting…');
        setTimeout(() => router.push('/select-workspace'), 800);
      } catch (err) {
        if (cancelled) return;
        setStatus('error');
        setMessage(
          err instanceof ApiError
            ? err.userMessage
            : 'Invalid or expired magic link. Request a new one.',
        );
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [token, router]);

  const verifyTotp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingTotpToken || totpCode.trim().length < 6) {
      setMessage('Enter a valid authenticator or recovery code.');
      return;
    }
    setTotpLoading(true);
    setMessage(null);
    try {
      const res = await verifyTotpLoginAction(pendingTotpToken, totpCode.trim());
      if (res.success) {
        setStatus('success');
        setMessage('Signed in. Redirecting…');
        setTimeout(() => router.push('/select-workspace'), 800);
      } else {
        setMessage(res.message || 'Invalid code');
        setTotpLoading(false);
      }
    } catch {
      setMessage('Verification failed. Try again.');
      setTotpLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      {status === 'loading' || status === 'idle' ? (
        <div className="flex items-center gap-2 text-xs text-fg-secondary font-mono">
          <Loader2 className="h-4 w-4 animate-spin" />
          Signing you in…
        </div>
      ) : null}

      {status === 'success' ? (
        <div className="flex items-start gap-2 rounded border border-success/20 bg-success/10 p-3 text-xs text-success">
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{message}</span>
        </div>
      ) : null}

      {status === 'totp' ? (
        <form onSubmit={verifyTotp} className="space-y-3" noValidate>
          <p className="text-xs text-fg-muted font-mono">
            Enter the 6-digit code from your authenticator app, or a recovery code.
          </p>
          <FormField
            id="magic-link-totp"
            label="Authentication code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            required
            value={totpCode}
            onChange={(e) => setTotpCode(e.target.value)}
            placeholder="123456"
          />
          {message ? <p className="text-xs font-mono text-danger">{message}</p> : null}
          <Button type="submit" className="w-full" disabled={totpLoading || totpCode.trim().length < 6}>
            {totpLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Verifying…
              </>
            ) : (
              'Verify and continue'
            )}
          </Button>
        </form>
      ) : null}

      {status === 'error' ? (
        <div className="space-y-3">
          <div className="flex items-start gap-2 rounded border border-danger/20 bg-danger/10 p-3 text-xs text-danger font-mono">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{message}</span>
          </div>
          <Link href="/login" className="text-xs font-mono text-fg-secondary hover:text-fg underline">
            Back to sign in
          </Link>
        </div>
      ) : null}
    </div>
  );
}

export default function MagicLinkPage() {
  return (
    <div className="min-h-screen w-full bg-bg flex items-center justify-center p-6">
      <div className="w-full max-w-md space-y-4 rounded-lg border border-border bg-surface p-6 shadow-sm">
        <h1 className="text-lg font-semibold text-fg tracking-tight">Magic link sign-in</h1>
        <p className="text-xs text-fg-muted font-mono">Completing your passwordless sign-in.</p>
        <Suspense fallback={<div className="text-xs font-mono text-fg-muted">Loading…</div>}>
          <MagicLinkRedeemContent />
        </Suspense>
      </div>
    </div>
  );
}
