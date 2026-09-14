'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Check, Loader2, AlertCircle } from 'lucide-react';
import Link from 'next/link';

import { AUTH_CONFIG } from '@/config/auth';
import {
  loginSchema,
  signupSchema,
  type LoginFormData,
  type SignupFormData,
} from '../schemas';
import { loginAction, signupAction, verifyTotpLoginAction } from '../actions';
import { FormField } from './form-field';
import { PasswordField } from './password-field';
import { cn } from '@/lib/utils';

export interface AuthFormProps {
  mode: 'login' | 'signup';
  className?: string;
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

  useEffect(() => {
    if (!isLogin) return;
    const fromOauth = searchParams.get('pendingTotp');
    if (fromOauth) {
      setPendingTotpToken(fromOauth);
      router.replace('/login');
    }
    const oauthError = searchParams.get('error');
    if (oauthError === 'oauth_authentication_failed') {
      setGeneralError('OAuth sign-in failed. Please try again.');
      router.replace('/login');
    }
    if (oauthError === 'oauth_not_configured') {
      setGeneralError('Social sign-in is not configured on this server.');
      router.replace('/login');
    }
  }, [isLogin, searchParams, router]);

  // React Hook Form for login
  const loginForm = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
      rememberMe: false,
    },
  });

  // React Hook Form for signup
  const signupForm = useForm<SignupFormData>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      agreeToTerms: true,
    },
  });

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
        setTimeout(() => {
          router.push('/select-workspace');
        }, 500);
      } else {
        setFormStatus('idle');
        setGeneralError(res.message || 'Authentication failed');
      }
    } catch {
      setFormStatus('idle');
      setGeneralError('An unexpected error occurred. Please try again.');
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
        setTimeout(() => {
          router.push('/select-workspace');
        }, 500);
      } else {
        setFormStatus('idle');
        setGeneralError(res.message || 'Invalid code');
      }
    } catch {
      setFormStatus('idle');
      setGeneralError('An unexpected error occurred. Please try again.');
    }
  };

  const onSignupSubmit = async (data: SignupFormData) => {
    setGeneralError(null);
    setFormStatus('loading');
    try {
      const res = await signupAction(data);
      if (res.success) {
        setFormStatus('success');
        setTimeout(() => {
          router.push('/select-workspace');
        }, 500);
      } else {
        setFormStatus('idle');
        setGeneralError(res.message || 'Signup failed');
      }
    } catch {
      setFormStatus('idle');
      setGeneralError('An unexpected error occurred. Please try again.');
    }
  };

  return (
    <div className={cn('w-full', className)}>
      {generalError && (
        <div
          role="alert"
          className="mb-3 flex items-start gap-1.5 rounded border border-danger/40 bg-danger/10 p-2.5 text-xs font-mono text-danger animate-in fade-in duration-150"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
          <span>{generalError}</span>
        </div>
      )}

      {isLogin ? (
        pendingTotpToken ? (
          <form onSubmit={onTotpSubmit} className="space-y-3" noValidate>
            <p className="text-xs text-neutral-600 dark:text-neutral-400 font-sans leading-relaxed">
              Enter the 6-digit code from your authenticator app, or a recovery code.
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
            <button
              type="submit"
              disabled={formStatus !== 'idle'}
              className={cn(
                'w-full h-9 mt-1 rounded font-mono font-semibold text-xs transition-all cursor-pointer flex items-center justify-center gap-2 shadow-xs select-none',
                'bg-brand text-brand-fg font-semibold hover:bg-brand-hover active:bg-brand-active shadow-sm active:scale-[0.99]',
                'disabled:pointer-events-none disabled:opacity-60'
              )}
            >
              {formStatus === 'loading' ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Verifying…</span>
                </span>
              ) : formStatus === 'success' ? (
                <span className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5" />
                  <span>{config.successMessage}</span>
                </span>
              ) : (
                <span>Verify and sign in</span>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setPendingTotpToken(null);
                setTotpCode('');
                setGeneralError(null);
              }}
              className="w-full text-center text-xs font-mono text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white underline underline-offset-2"
            >
              ← Back to password
            </button>
          </form>
        ) : (
        <form
          onSubmit={loginForm.handleSubmit(onLoginSubmit)}
          className="space-y-3"
          noValidate
        >
          <FormField
            id="login-email"
            label="Work email"
            type="email"
            placeholder="name@company.com"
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
                href="/forgot-password"
                className="text-[11px] font-mono text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white hover:underline transition-colors select-none"
              >
                Forgot password?
              </Link>
            }
            {...loginForm.register('password')}
          />

          <div className="flex items-center justify-between pt-0.5">
            <label
              htmlFor="rememberMe"
              className="flex items-center gap-2 text-xs font-mono text-neutral-600 dark:text-neutral-400 cursor-pointer select-none"
            >
              <input
                id="rememberMe"
                type="checkbox"
                disabled={formStatus !== 'idle'}
                className="h-3.5 w-3.5 rounded border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-[#141414] accent-brand cursor-pointer"
                {...loginForm.register('rememberMe')}
              />
              <span>Remember for 30 days</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={formStatus !== 'idle'}
            className={cn(
              'w-full h-9 mt-1 rounded font-mono font-semibold text-xs transition-all cursor-pointer flex items-center justify-center gap-2 shadow-xs select-none',
              'bg-brand text-brand-fg font-semibold hover:bg-brand-hover active:bg-brand-active shadow-sm active:scale-[0.99]',
              'disabled:pointer-events-none disabled:opacity-60'
            )}
          >
            {formStatus === 'loading' ? (
              <span className="flex items-center gap-2">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>{config.submittingButton}</span>
              </span>
            ) : formStatus === 'success' ? (
              <span className="flex items-center gap-2">
                <Check className="h-3.5 w-3.5" />
                <span>{config.successMessage}</span>
              </span>
            ) : (
              <span>{config.submitButton}</span>
            )}
          </button>
        </form>
        )
      ) : (
        <form
          onSubmit={signupForm.handleSubmit(onSignupSubmit)}
          className="space-y-2.5"
          noValidate
        >
          <FormField
            id="signup-name"
            label="Full name"
            type="text"
            placeholder="Alex Rivera"
            autoComplete="name"
            required
            disabled={formStatus !== 'idle'}
            error={signupForm.formState.errors.name?.message}
            {...signupForm.register('name')}
          />

          <FormField
            id="signup-email"
            label="Work email"
            type="email"
            placeholder="alex@company.com"
            autoComplete="email"
            required
            disabled={formStatus !== 'idle'}
            error={signupForm.formState.errors.email?.message}
            {...signupForm.register('email')}
          />

          <PasswordField
            id="signup-password"
            label="Password"
            placeholder="Min 8 characters (1 upper, 1 number)"
            autoComplete="new-password"
            required
            disabled={formStatus !== 'idle'}
            error={signupForm.formState.errors.password?.message}
            {...signupForm.register('password')}
          />

          <div className="pt-0.5">
            <label
              htmlFor="agreeToTerms"
              className="flex items-start gap-2 text-[11px] font-mono text-neutral-600 dark:text-neutral-400 cursor-pointer select-none leading-tight"
            >
              <input
                id="agreeToTerms"
                type="checkbox"
                disabled={formStatus !== 'idle'}
                className="mt-0.5 h-3.5 w-3.5 rounded border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-[#141414] accent-brand cursor-pointer"
                {...signupForm.register('agreeToTerms')}
              />
              <span>
                I agree to the{' '}
                <Link
                  href={AUTH_CONFIG.legal.termsUrl}
                  className="font-medium text-neutral-900 dark:text-white underline underline-offset-2"
                >
                  {AUTH_CONFIG.legal.termsLabel}
                </Link>{' '}
                and{' '}
                <Link
                  href={AUTH_CONFIG.legal.privacyUrl}
                  className="font-medium text-neutral-900 dark:text-white underline underline-offset-2"
                >
                  {AUTH_CONFIG.legal.privacyLabel}
                </Link>
                .
              </span>
            </label>
            {signupForm.formState.errors.agreeToTerms && (
              <p className="mt-0.5 text-[11px] font-mono text-danger">
                {signupForm.formState.errors.agreeToTerms.message}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={formStatus !== 'idle'}
            className={cn(
              'w-full h-9 mt-1 rounded font-mono font-semibold text-xs transition-all cursor-pointer flex items-center justify-center gap-2 shadow-xs select-none',
              'bg-brand text-brand-fg font-semibold hover:bg-brand-hover active:bg-brand-active shadow-sm active:scale-[0.99]',
              'disabled:pointer-events-none disabled:opacity-60'
            )}
          >
            {formStatus === 'loading' ? (
              <span className="flex items-center gap-2">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>{config.submittingButton}</span>
              </span>
            ) : formStatus === 'success' ? (
              <span className="flex items-center gap-2">
                <Check className="h-3.5 w-3.5" />
                <span>{config.successMessage}</span>
              </span>
            ) : (
              <span>{config.submitButton}</span>
            )}
          </button>
        </form>
      )}
    </div>
  );
}
