'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { AuthShell } from '@/features/auth/components/auth-shell';
import { AuthSurface } from '@/features/auth/components/auth-surface';
import { AuthHeader } from '@/features/auth/components/auth-header';
import { AuthAlert } from '@/features/auth/components/auth-alert';
import { AUTH_CONFIG } from '@/config/auth';
import { authApi, ApiError } from '@/lib/api';

function VerifyEmailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('Missing verification token.');
      return;
    }

    let cancelled = false;
    const run = async () => {
      setStatus('loading');
      try {
        const res = await authApi.verifyEmail(token);
        if (cancelled) return;
        setEmail(res.email);
        setStatus('success');
        setMessage('Your email is verified. You can continue to the dashboard.');
        setTimeout(() => router.push(AUTH_CONFIG.routes.selectWorkspace), 1500);
      } catch (err) {
        if (cancelled) return;
        setStatus('error');
        setMessage(err instanceof ApiError ? err.userMessage : 'Verification failed');
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [token, router]);

  return (
    <div className="space-y-4">
      {status === 'loading' || status === 'idle' ? (
        <div className="flex items-center gap-2 font-mono text-xs text-fg-secondary">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          Verifying…
        </div>
      ) : null}

      {status === 'success' ? (
        <AuthAlert tone="success">
          {email ? (
            <>
              Verified <span className="font-medium text-fg">{email}</span>. {message}
            </>
          ) : (
            message
          )}
        </AuthAlert>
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

export function VerifyEmailPageClient() {
  return (
    <AuthShell>
      <AuthSurface eyebrow="DEVELOPER ACCESS" narrow>
        <div className="space-y-5">
          <AuthHeader
            title="Verify your email"
            subtitle="Confirming your JobOrc account email address."
          />
          <Suspense fallback={<p className="font-mono text-xs text-fg-muted">Loading…</p>}>
            <VerifyEmailContent />
          </Suspense>
        </div>
      </AuthSurface>
    </AuthShell>
  );
}
