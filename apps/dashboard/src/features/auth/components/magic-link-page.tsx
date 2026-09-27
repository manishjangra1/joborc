'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { AuthShell } from '@/features/auth/components/auth-shell';
import { AuthSurface } from '@/features/auth/components/auth-surface';
import { AuthHeader } from '@/features/auth/components/auth-header';
import { AuthAlert } from '@/features/auth/components/auth-alert';
import { AuthSubmitButton } from '@/features/auth/components/auth-submit-button';
import { FormField } from '@/features/auth/components/form-field';
import { AUTH_CONFIG } from '@/config/auth';
import { authApi, ApiError } from '@/lib/api';
import { verifyTotpLoginAction } from '@/features/auth/actions';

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
        setTimeout(() => router.push(AUTH_CONFIG.routes.selectWorkspace), 800);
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
        setTimeout(() => router.push(AUTH_CONFIG.routes.selectWorkspace), 800);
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
        <div className="flex items-center gap-2 font-mono text-xs text-fg-secondary">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          Signing you in…
        </div>
      ) : null}

      {status === 'success' ? <AuthAlert tone="success">{message}</AuthAlert> : null}

      {status === 'totp' ? (
        <form onSubmit={verifyTotp} className="space-y-3.5" noValidate>
          <p className="text-sm text-fg-secondary">
            Two-step verification. Enter the 6-digit code from your authenticator, or a recovery
            code.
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
          {message ? <AuthAlert tone="danger">{message}</AuthAlert> : null}
          <AuthSubmitButton
            state={totpLoading ? 'loading' : 'idle'}
            idleLabel="Verify and continue"
            loadingLabel="Verifying…"
            disabled={totpCode.trim().length < 6}
          />
        </form>
      ) : null}

      {status === 'error' ? (
        <div className="space-y-3">
          <AuthAlert tone="danger">{message}</AuthAlert>
          <Link
            href={AUTH_CONFIG.routes.login}
            className="inline-flex font-mono text-xs text-fg-secondary underline hover:text-fg"
          >
            ← Back to sign in
          </Link>
        </div>
      ) : null}
    </div>
  );
}

export function MagicLinkPageClient() {
  return (
    <AuthShell>
      <AuthSurface eyebrow="DEVELOPER ACCESS" narrow>
        <div className="space-y-5">
          <AuthHeader
            title="Magic link sign-in"
            subtitle="Completing your passwordless sign-in."
          />
          <Suspense fallback={<p className="font-mono text-xs text-fg-muted">Loading…</p>}>
            <MagicLinkRedeemContent />
          </Suspense>
        </div>
      </AuthSurface>
    </AuthShell>
  );
}
