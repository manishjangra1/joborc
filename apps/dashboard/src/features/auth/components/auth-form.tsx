'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';

import { AUTH_CONFIG, AUTH_PASSWORD_POLICY } from '@/config/auth';
import {
  loginSchema,
  signupSchema,
  type LoginFormData,
  type SignupFormData,
} from '../schemas';
import { loginAction, signupAction, verifyTotpLoginAction } from '../actions';
import { FormField } from './form-field';
import { PasswordField } from './password-field';
import { AuthAlert } from './auth-alert';
import { AuthSubmitButton } from './auth-submit-button';
import { cn } from '@/lib/utils';
import { ApiError } from '@/lib/api';

export interface AuthFormProps {
  mode: 'login' | 'signup';
  className?: string;
}

function mapAuthError(message: string | undefined, status?: number): string {
  if (status === 429) {
    return 'Too many attempts. Wait a moment and try again.';
  }
  if (status === 401 || status === 403) {
    return 'Incorrect email or password.';
  }
  return message || 'Something went wrong. Please try again.';
}

export function AuthForm({ mode, className }: AuthFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [formStatus, setFormStatus] = useState<'idle' | 'loading' | 'success'>('idle');
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [pendingTotpToken, setPendingTotpToken] = useState<string | null>(null);
  const [totpCode, setTotpCode] = useState('');

  const isLogin = mode === 'login';
  const config = isLogin ? AUTH_CONFIG.login : AUTH_CONFIG.signup;
  const nextPath = searchParams.get('next');

  useEffect(() => {
    if (!isLogin) return;
    const fromOauth = searchParams.get('pendingTotp');
    if (fromOauth) {
      setPendingTotpToken(fromOauth);
    }
  }, [isLogin, searchParams]);

  const loginForm = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const signupForm = useForm<SignupFormData>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      agreeToTerms: true,
    },
  });

  const redirectAfterAuth = () => {
    const target =
      nextPath && nextPath.startsWith('/') && !nextPath.startsWith('//')
        ? nextPath
        : AUTH_CONFIG.routes.selectWorkspace;
    router.push(target);
  };

  const onLoginSubmit = async (data: LoginFormData) => {
    setGeneralError(null);
    setFormStatus('loading');
    try {
      const res = await loginAction(data);
      if (res.requiresTotp && res.pendingToken) {
        setPendingTotpToken(res.pendingToken);
        setFormStatus('idle');
        return;
      }
      if (res.success) {
        setFormStatus('success');
        setTimeout(redirectAfterAuth, 400);
      } else {
        setFormStatus('idle');
        setGeneralError(mapAuthError(res.message));
      }
    } catch (err) {
      setFormStatus('idle');
      const status = err instanceof ApiError ? err.status : undefined;
      const message = err instanceof ApiError ? err.userMessage : undefined;
      setGeneralError(mapAuthError(message, status));
    }
  };

  const onTotpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingTotpToken || totpCode.trim().length < 6) {
      setGeneralError('Enter a valid authenticator or recovery code.');
      return;
    }
    setGeneralError(null);
    setFormStatus('loading');
    try {
      const res = await verifyTotpLoginAction(pendingTotpToken, totpCode.trim());
      if (res.success) {
        setFormStatus('success');
        setTimeout(redirectAfterAuth, 400);
      } else {
        setFormStatus('idle');
        setGeneralError(res.message || 'Invalid code');
      }
    } catch {
      setFormStatus('idle');
      setGeneralError('Verification failed. Please try again.');
    }
  };

  const onSignupSubmit = async (data: SignupFormData) => {
    setGeneralError(null);
    setFormStatus('loading');
    try {
      const res = await signupAction(data);
      if (res.success) {
        setFormStatus('success');
        setTimeout(redirectAfterAuth, 400);
      } else {
        setFormStatus('idle');
        setGeneralError(res.message || 'Signup failed');
      }
    } catch (err) {
      setFormStatus('idle');
      const status = err instanceof ApiError ? err.status : undefined;
      const message = err instanceof ApiError ? err.userMessage : undefined;
      setGeneralError(mapAuthError(message, status));
    }
  };

  return (
    <div className={cn('w-full', className)}>
      {generalError ? (
        <AuthAlert tone="danger" className="mb-3">
          {generalError}
        </AuthAlert>
      ) : null}

      {isLogin ? (
        pendingTotpToken ? (
          <form onSubmit={onTotpSubmit} className="space-y-3.5" noValidate>
            <p className="text-sm leading-relaxed text-fg-secondary">
              Two-step verification. Enter the 6-digit code from your authenticator, or a recovery
              code.
            </p>
            <FormField
              id="totp-code"
              label="Authentication code"
              type="text"
              inputMode="numeric"
              placeholder="000000"
              autoComplete="one-time-code"
              required
              disabled={formStatus !== 'idle'}
              value={totpCode}
              onChange={(e) => setTotpCode(e.target.value)}
            />
            <AuthSubmitButton
              state={formStatus}
              idleLabel="Verify and sign in"
              loadingLabel="Verifying…"
              successLabel={config.successMessage}
            />
            <button
              type="button"
              onClick={() => {
                setPendingTotpToken(null);
                setTotpCode('');
                setGeneralError(null);
              }}
              className="w-full cursor-pointer text-center font-mono text-xs text-fg-muted underline underline-offset-2 transition-colors hover:text-fg"
            >
              ← Back to password
            </button>
          </form>
        ) : (
          <form
            onSubmit={loginForm.handleSubmit(onLoginSubmit)}
            className="space-y-3.5"
            noValidate
          >
            <FormField
              id="login-email"
              label={AUTH_CONFIG.login.emailLabel}
              type="email"
              placeholder={AUTH_CONFIG.login.emailPlaceholder}
              autoComplete="email"
              required
              disabled={formStatus !== 'idle'}
              error={loginForm.formState.errors.email?.message}
              {...loginForm.register('email')}
            />

            <PasswordField
              id="login-password"
              label="Password"
              placeholder="••••••••••••"
              autoComplete="current-password"
              required
              disabled={formStatus !== 'idle'}
              error={loginForm.formState.errors.password?.message}
              rightAction={
                <Link
                  href={AUTH_CONFIG.routes.forgotPassword}
                  className="font-mono text-[11px] text-fg-muted transition-colors hover:text-fg hover:underline"
                >
                  Forgot password?
                </Link>
              }
              {...loginForm.register('password')}
            />

            <AuthSubmitButton
              state={formStatus}
              idleLabel={config.submitButton}
              loadingLabel={config.submittingButton}
              successLabel={config.successMessage}
            />
          </form>
        )
      ) : (
        <form
          onSubmit={signupForm.handleSubmit(onSignupSubmit)}
          className="space-y-3.5"
          noValidate
        >
          <FormField
            id="signup-name"
            label={AUTH_CONFIG.signup.nameLabel}
            type="text"
            placeholder={AUTH_CONFIG.signup.namePlaceholder}
            autoComplete="name"
            required
            disabled={formStatus !== 'idle'}
            error={signupForm.formState.errors.name?.message}
            {...signupForm.register('name')}
          />

          <FormField
            id="signup-email"
            label={AUTH_CONFIG.signup.emailLabel}
            type="email"
            placeholder={AUTH_CONFIG.signup.emailPlaceholder}
            autoComplete="email"
            required
            disabled={formStatus !== 'idle'}
            error={signupForm.formState.errors.email?.message}
            {...signupForm.register('email')}
          />

          <PasswordField
            id="signup-password"
            label="Password"
            placeholder={`At least ${AUTH_PASSWORD_POLICY.minLength} characters`}
            autoComplete="new-password"
            required
            disabled={formStatus !== 'idle'}
            helperText={`Must be ${AUTH_PASSWORD_POLICY.minLength}–${AUTH_PASSWORD_POLICY.maxLength} characters.`}
            error={signupForm.formState.errors.password?.message}
            {...signupForm.register('password')}
          />

          <div className="pt-0.5">
            <label
              htmlFor="agreeToTerms"
              className="flex cursor-pointer select-none items-start gap-2 font-mono text-[11px] leading-snug text-fg-secondary"
            >
              <input
                id="agreeToTerms"
                type="checkbox"
                disabled={formStatus !== 'idle'}
                className="mt-0.5 h-3.5 w-3.5 cursor-pointer accent-[var(--joborc-color-brand)]"
                {...signupForm.register('agreeToTerms')}
              />
              <span>
                I agree to the{' '}
                <Link
                  href={AUTH_CONFIG.legal.termsUrl}
                  className="font-medium text-fg underline underline-offset-2"
                >
                  {AUTH_CONFIG.legal.termsLabel}
                </Link>{' '}
                and{' '}
                <Link
                  href={AUTH_CONFIG.legal.privacyUrl}
                  className="font-medium text-fg underline underline-offset-2"
                >
                  {AUTH_CONFIG.legal.privacyLabel}
                </Link>
                .
              </span>
            </label>
            {signupForm.formState.errors.agreeToTerms ? (
              <p className="mt-1 font-mono text-[11px] text-danger">
                {signupForm.formState.errors.agreeToTerms.message}
              </p>
            ) : null}
          </div>

          <AuthSubmitButton
            state={formStatus}
            idleLabel={config.submitButton}
            loadingLabel={config.submittingButton}
            successLabel={config.successMessage}
          />
        </form>
      )}
    </div>
  );
}
