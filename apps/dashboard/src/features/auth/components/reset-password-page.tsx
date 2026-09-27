'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AuthShell } from '@/features/auth/components/auth-shell';
import { AuthSurface } from '@/features/auth/components/auth-surface';
import { AuthHeader } from '@/features/auth/components/auth-header';
import { AuthAlert } from '@/features/auth/components/auth-alert';
import { AuthSubmitButton } from '@/features/auth/components/auth-submit-button';
import { PasswordField } from '@/features/auth/components/password-field';
import { resetPasswordSchema, type ResetPasswordFormData } from '@/features/auth/schemas';
import { AUTH_CONFIG, AUTH_PASSWORD_POLICY } from '@/config/auth';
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
      setTimeout(() => router.push(AUTH_CONFIG.routes.login), 1500);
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
        <AuthAlert tone="danger">
          Missing reset token. Open the link from your email, or request a new one.
        </AuthAlert>
        <Link
          href={AUTH_CONFIG.routes.forgotPassword}
          className="inline-flex font-mono text-xs text-fg-secondary hover:text-fg"
        >
          Request a new reset link
        </Link>
      </div>
    );
  }

  if (status === 'success') {
    return (
      <AuthAlert tone="success">
        Password updated. Other sessions were signed out. Redirecting to sign in…
      </AuthAlert>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3.5" noValidate>
      <PasswordField
        id="reset-password"
        label="New password"
        placeholder={`At least ${AUTH_PASSWORD_POLICY.minLength} characters`}
        autoComplete="new-password"
        required
        disabled={status === 'submitting'}
        helperText={`Must be ${AUTH_PASSWORD_POLICY.minLength}–${AUTH_PASSWORD_POLICY.maxLength} characters.`}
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

      {error ? <AuthAlert tone="danger">{error}</AuthAlert> : null}

      <AuthSubmitButton
        state={status === 'submitting' ? 'loading' : 'idle'}
        idleLabel="Update password"
        loadingLabel="Updating…"
      />

      <Link
        href={AUTH_CONFIG.routes.login}
        className="inline-flex font-mono text-xs text-fg-secondary hover:text-fg"
      >
        ← Back to sign in
      </Link>
    </form>
  );
}

export function ResetPasswordPageClient() {
  return (
    <AuthShell>
      <AuthSurface eyebrow="ACCOUNT RECOVERY" narrow>
        <div className="space-y-5">
          <AuthHeader
            title="Reset password"
            subtitle="Choose a new password for your JobOrc account."
          />
          <Suspense fallback={<p className="font-mono text-xs text-fg-muted">Loading…</p>}>
            <ResetPasswordContent />
          </Suspense>
        </div>
      </AuthSurface>
    </AuthShell>
  );
}
