'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import { AuthHeader } from './auth-header';
import { SocialLogin } from './social-login';
import { AuthDivider } from './auth-divider';
import { AuthForm } from './auth-form';
import { TrustIndicators } from './trust-indicators';
import { AuthFooter } from './auth-footer';
import { AUTH_CONFIG } from '@/config/auth';

export interface AuthPanelProps {
  mode: 'login' | 'signup';
  className?: string;
}

export function AuthPanel({ mode, className }: AuthPanelProps) {
  const isLogin = mode === 'login';
  const config = isLogin ? AUTH_CONFIG.login : AUTH_CONFIG.signup;

  return (
    <div className="w-full flex items-center justify-center">
      <div
        className={cn(
          'w-full max-w-[420px] rounded-[20px] border border-border bg-surface p-6 sm:p-10 md:p-12',
          'shadow-[0_10px_30px_rgba(0,0,0,0.04)]',
          'flex flex-col gap-6',
          className
        )}
      >
        <AuthHeader
          eyebrow={config.eyebrow}
          title={config.title}
          description={config.description}
        />

        <SocialLogin />

        <AuthDivider />

        <AuthForm mode={mode} />

        <TrustIndicators />

        <AuthFooter mode={mode} />
      </div>
    </div>
  );
}
