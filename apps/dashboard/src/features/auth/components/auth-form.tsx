'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Check, Loader2 } from 'lucide-react';
import Link from 'next/link';

import { AUTH_CONFIG } from '@/config/auth';
import {
  loginSchema,
  signupSchema,
  type LoginFormData,
  type SignupFormData,
} from '../schemas';
import { loginAction, signupAction } from '../actions';
import { FormField } from './form-field';
import { PasswordField } from './password-field';
import { cn } from '@/lib/utils';

export interface AuthFormProps {
  mode: 'login' | 'signup';
  className?: string;
}

export function AuthForm({ mode, className }: AuthFormProps) {
  const router = useRouter();
  const [formStatus, setFormStatus] = useState<'idle' | 'loading' | 'success'>('idle');
  const [generalError, setGeneralError] = useState<string | null>(null);

  const isLogin = mode === 'login';
  const config = isLogin ? AUTH_CONFIG.login : AUTH_CONFIG.signup;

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
      if (res.success) {
        setFormStatus('success');
        setTimeout(() => {
          router.push('/app');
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

  const onSignupSubmit = async (data: SignupFormData) => {
    setGeneralError(null);
    setFormStatus('loading');
    try {
      const res = await signupAction(data);
      if (res.success) {
        setFormStatus('success');
        setTimeout(() => {
          router.push('/app');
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
          className="mb-5 rounded-[12px] border border-danger/20 bg-danger/5 p-3.5 text-xs text-danger font-medium font-sans animate-in fade-in duration-150"
        >
          {generalError}
        </div>
      )}

      {isLogin ? (
        <form
          onSubmit={loginForm.handleSubmit(onLoginSubmit)}
          className="space-y-5"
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
                href="#forgot"
                className="text-[13px] font-medium text-fg-secondary hover:text-fg hover:underline transition-colors select-none font-sans"
              >
                Forgot password?
              </Link>
            }
            {...loginForm.register('password')}
          />

          <div className="flex items-center justify-between pt-0.5">
            <label className="flex items-center gap-2.5 text-[13px] text-fg-secondary cursor-pointer select-none font-sans">
              <input
                type="checkbox"
                id="rememberMe"
                className="h-4 w-4 rounded border-border text-fg focus:ring-fg focus:ring-offset-0 transition-colors"
                disabled={formStatus !== 'idle'}
                {...loginForm.register('rememberMe')}
              />
              <span>Remember this device for 30 days</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={formStatus !== 'idle'}
            className={cn(
              'group relative flex h-[52px] w-full items-center justify-center rounded-[12px] bg-[#111111] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-all duration-150',
              'hover:bg-[#1B1B1B] active:scale-[0.99] cursor-pointer',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2',
              'disabled:pointer-events-none disabled:opacity-80'
            )}
          >
            {formStatus === 'loading' ? (
              <span className="flex items-center gap-2 font-sans font-medium text-white/90">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>{config.submittingButton}</span>
              </span>
            ) : formStatus === 'success' ? (
              <span className="flex items-center gap-2 font-sans font-medium text-white">
                <Check className="h-4 w-4 text-white animate-in zoom-in-50 duration-200" />
                <span>{config.successMessage}</span>
              </span>
            ) : (
              <span className="font-sans text-[15px] font-medium tracking-tight">
                {config.submitButton}
              </span>
            )}
          </button>
        </form>
      ) : (
        <form
          onSubmit={signupForm.handleSubmit(onSignupSubmit)}
          className="space-y-5"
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
            placeholder="Minimum 8 characters"
            autoComplete="new-password"
            required
            disabled={formStatus !== 'idle'}
            error={signupForm.formState.errors.password?.message}
            helperText="Include 8+ characters, uppercase letter, and number."
            {...signupForm.register('password')}
          />

          <div className="pt-0.5">
            <label className="flex items-start gap-2.5 text-[13px] text-fg-secondary cursor-pointer select-none font-sans leading-snug">
              <input
                type="checkbox"
                id="agreeToTerms"
                className="mt-0.5 h-4 w-4 shrink-0 rounded border-border text-fg focus:ring-fg focus:ring-offset-0 transition-colors"
                disabled={formStatus !== 'idle'}
                {...signupForm.register('agreeToTerms')}
              />
              <span>
                I agree to the{' '}
                <Link
                  href={AUTH_CONFIG.legal.termsUrl}
                  className="font-medium text-fg hover:underline"
                >
                  {AUTH_CONFIG.legal.termsLabel}
                </Link>{' '}
                and{' '}
                <Link
                  href={AUTH_CONFIG.legal.privacyUrl}
                  className="font-medium text-fg hover:underline"
                >
                  {AUTH_CONFIG.legal.privacyLabel}
                </Link>
                .
              </span>
            </label>
            {signupForm.formState.errors.agreeToTerms && (
              <p className="mt-1 text-[12px] font-medium text-danger">
                {signupForm.formState.errors.agreeToTerms.message}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={formStatus !== 'idle'}
            className={cn(
              'group relative flex h-[52px] w-full items-center justify-center rounded-[12px] bg-[#111111] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-all duration-150',
              'hover:bg-[#1B1B1B] active:scale-[0.99] cursor-pointer',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2',
              'disabled:pointer-events-none disabled:opacity-80'
            )}
          >
            {formStatus === 'loading' ? (
              <span className="flex items-center gap-2 font-sans font-medium text-white/90">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>{config.submittingButton}</span>
              </span>
            ) : formStatus === 'success' ? (
              <span className="flex items-center gap-2 font-sans font-medium text-white">
                <Check className="h-4 w-4 text-white animate-in zoom-in-50 duration-200" />
                <span>{config.successMessage}</span>
              </span>
            ) : (
              <span className="font-sans text-[15px] font-medium tracking-tight">
                {config.submitButton}
              </span>
            )}
          </button>
        </form>
      )}
    </div>
  );
}
