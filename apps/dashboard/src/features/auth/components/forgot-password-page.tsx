'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AuthShell } from '@/features/auth/components/auth-shell';
import { AuthSurface } from '@/features/auth/components/auth-surface';
import { AuthHeader } from '@/features/auth/components/auth-header';
import { AuthAlert } from '@/features/auth/components/auth-alert';
import { AuthSubmitButton } from '@/features/auth/components/auth-submit-button';
import { FormField } from '@/features/auth/components/form-field';
import { forgotPasswordSchema, type ForgotPasswordFormData } from '@/features/auth/schemas';
import { AUTH_CONFIG } from '@/config/auth';
import { authApi, ApiError } from '@/lib/api';

export function ForgotPasswordPageClient() {
  const [status, setStatus] = useState<'idle' | 'submitting' | 'sent'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [submittedEmail, setSubmittedEmail] = useState('');

  const form = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setError(null);
    setStatus('submitting');
    try {
      const email = values.email.trim().toLowerCase();
      await authApi.forgotPassword(email);
      setSubmittedEmail(email);
      setStatus('sent');
    } catch (err) {
      setStatus('idle');
      const statusCode = err instanceof ApiError ? err.status : undefined;
      if (statusCode === 429) {
        setError('Too many requests. Wait a moment and try again.');
      } else {
        setError(err instanceof ApiError ? err.userMessage : 'Unable to send reset email');
      }
    }
  });

  return (
    <AuthShell>
      <AuthSurface eyebrow="ACCOUNT RECOVERY" narrow>
        <div className="space-y-5">
          <AuthHeader
            title="Forgot password"
            subtitle="Enter your email and we'll send a reset link if an account exists."
          />

          {status === 'sent' ? (
            <div className="space-y-4">
              <AuthAlert tone="success">
                If an account exists for{' '}
                <span className="font-medium text-fg">{submittedEmail}</span>, a password reset
                link is on its way. Check your inbox and spam folder.
              </AuthAlert>
              <Link
                href={AUTH_CONFIG.routes.login}
                className="inline-flex font-mono text-xs text-fg-secondary transition-colors hover:text-fg"
              >
                ← Back to sign in
              </Link>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="space-y-3.5" noValidate>
              <FormField
                id="forgot-email"
                label={AUTH_CONFIG.login.emailLabel}
                type="email"
                placeholder={AUTH_CONFIG.login.emailPlaceholder}
                autoComplete="email"
                required
                disabled={status === 'submitting'}
                error={form.formState.errors.email?.message}
                {...form.register('email')}
              />

              {error ? <AuthAlert tone="danger">{error}</AuthAlert> : null}

              <AuthSubmitButton
                state={status === 'submitting' ? 'loading' : 'idle'}
                idleLabel="Send reset link"
                loadingLabel="Sending…"
              />

              <Link
                href={AUTH_CONFIG.routes.login}
                className="inline-flex font-mono text-xs text-fg-secondary transition-colors hover:text-fg"
              >
                ← Back to sign in
              </Link>
            </form>
          )}
        </div>
      </AuthSurface>
    </AuthShell>
  );
}
