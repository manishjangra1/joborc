'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { authApi, ApiError } from '@/lib/api';

function VerifyEmailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState<string | null>(null);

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
        setStatus('success');
        setMessage(`Verified ${res.email}. You can continue to the dashboard.`);
        setTimeout(() => router.push('/select-workspace'), 1500);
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
    <div className="min-h-screen w-full bg-bg flex items-center justify-center p-6">
      <div className="w-full max-w-md space-y-4 rounded-lg border border-border bg-surface p-6 shadow-sm">
        <h1 className="text-lg font-semibold text-fg tracking-tight">Verify email</h1>
        <p className="text-xs text-fg-muted font-mono">Confirming your JobOrc account email address.</p>

        {status === 'loading' || status === 'idle' ? (
          <div className="flex items-center gap-2 text-xs text-fg-secondary font-mono">
            <Loader2 className="h-4 w-4 animate-spin" />
            Verifying…
          </div>
        ) : null}

        {status === 'success' ? (
          <div className="flex items-start gap-2 rounded border border-success/20 bg-success/10 p-3 text-xs text-success">
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{message}</span>
          </div>
        ) : null}

        {status === 'error' ? (
          <div className="flex items-start gap-2 rounded border border-danger/20 bg-danger/10 p-3 text-xs text-danger font-mono">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{message}</span>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="min-h-screen w-full bg-bg" />}>
      <VerifyEmailContent />
    </Suspense>
  );
}
