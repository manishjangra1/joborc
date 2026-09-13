'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, CheckCircle2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FormField } from '@/features/auth/components/form-field';
import { forgotPasswordSchema, type ForgotPasswordFormData } from '@/features/auth/schemas';
import { authApi, ApiError } from '@/lib/api';

export default function ForgotPasswordPage() {
  const [status, setStatus] = useState<'idle' | 'submitting' | 'sent'>('idle');
  const [error, setError] = useState<string | null>(null);

  const form = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setError(null);
    setStatus('submitting');
    try {
      await authApi.forgotPassword(values.email.trim().toLowerCase());
      setStatus('sent');
    } catch (err) {
      setStatus('idle');
      setError(err instanceof ApiError ? err.userMessage : 'Unable to send reset email');
    }
  });

  return (
    <div className="min-h-screen w-full bg-bg flex items-center justify-center p-6">
      <div className="w-full max-w-md space-y-5 rounded-lg border border-border bg-surface p-6 shadow-sm">
        <div className="space-y-1">
          <h1 className="text-lg font-semibold text-fg tracking-tight">Forgot password</h1>
          <p className="text-xs text-fg-muted font-mono">
            Enter your account email. If it exists, we&apos;ll send a reset link.
          </p>
        </div>

        {status === 'sent' ? (
          <div className="space-y-4">
            <div className="flex items-start gap-2 rounded border border-success/20 bg-success/10 p-3 text-xs text-success">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                If an account exists for that email, a password reset link is on its way. Check your
                inbox and spam folder.
              </span>
            </div>
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 text-xs font-mono text-fg-secondary hover:text-fg"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to sign in
            </Link>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-3" noValidate>
            <FormField
              id="forgot-email"
              label="Work email"
              type="email"
              placeholder="name@company.com"
              autoComplete="email"
              required
              disabled={status === 'submitting'}
              error={form.formState.errors.email?.message}
              {...form.register('email')}
            />

            {error ? (
              <p className="text-xs font-mono text-danger">{error}</p>
            ) : null}

            <Button type="submit" className="w-full" disabled={status === 'submitting'}>
              {status === 'submitting' ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Sending…
                </>
              ) : (
                'Send reset link'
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
        )}
      </div>
    </div>
  );
}
