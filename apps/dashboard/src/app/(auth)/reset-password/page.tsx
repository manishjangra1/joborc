'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, CheckCircle2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PasswordField } from '@/features/auth/components/password-field';
import { resetPasswordSchema, type ResetPasswordFormData } from '@/features/auth/schemas';
import { authApi, ApiError } from '@/lib/api';

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success'>('idle');
  const [error, setError] = useState<string | null>(null);

  const form = useForm<ResetPasswordFormData>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    if (!token) {
      setError('Missing or invalid reset token. Request a new link.');
      return;
    }
    setError(null);
    setStatus('submitting');
    try {
      await authApi.resetPassword({ token, newPassword: values.password });
      setStatus('success');
      setTimeout(() => router.push('/login'), 1500);
    } catch (err) {
      setStatus('idle');
      setError(
        err instanceof ApiError
          ? err.userMessage
          : 'Unable to reset password. The link may be expired.',
      );
    }
  });

  if (!token) {
    return (
      <div className="space-y-4">
        <p className="text-xs font-mono text-danger">
          Missing reset token. Open the link from your email, or request a new one.
        </p>
        <Link
          href="/forgot-password"
          className="inline-flex items-center gap-1.5 text-xs font-mono text-fg-secondary hover:text-fg"
        >
          Request a new reset link
        </Link>
      </div>
    );
  }

  if (status === 'success') {
    return (
      <div className="space-y-4">
        <div className="flex items-start gap-2 rounded border border-success/20 bg-success/10 p-3 text-xs text-success">
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
          <span>Password updated. All other sessions were signed out. Redirecting to sign in…</span>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3" noValidate>
      <PasswordField
        id="reset-password"
        label="New password"
        placeholder="••••••••••••"
        autoComplete="new-password"
        required
        disabled={status === 'submitting'}
        error={form.formState.errors.password?.message}
        {...form.register('password')}
      />
      <PasswordField
        id="reset-password-confirm"
        label="Confirm password"
        placeholder="••••••••••••"
        autoComplete="new-password"
        required
        disabled={status === 'submitting'}
        error={form.formState.errors.confirmPassword?.message}
        {...form.register('confirmPassword')}
      />

      {error ? <p className="text-xs font-mono text-danger">{error}</p> : null}

      <Button type="submit" className="w-full" disabled={status === 'submitting'}>
        {status === 'submitting' ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Updating…
          </>
        ) : (
          'Update password'
        )}
      </Button>

      <Link
        href="/login"
        className="inline-flex items-center gap-1.5 text-xs font-mono text-fg-secondary hover:text-fg"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to sign in
      </Link>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen w-full bg-bg flex items-center justify-center p-6">
      <div className="w-full max-w-md space-y-5 rounded-lg border border-border bg-surface p-6 shadow-sm">
        <div className="space-y-1">
          <h1 className="text-lg font-semibold text-fg tracking-tight">Reset password</h1>
          <p className="text-xs text-fg-muted font-mono">
            Choose a new password for your JobOrc account.
          </p>
        </div>
        <Suspense fallback={<div className="text-xs font-mono text-fg-muted">Loading…</div>}>
          <ResetPasswordContent />
        </Suspense>
      </div>
    </div>
  );
}
