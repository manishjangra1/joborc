'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import { AuthHeader } from './auth-header';
import { SocialLogin } from './social-login';
import { AuthDivider } from './auth-divider';
import { AuthForm } from './auth-form';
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
    <div
      className={cn(
        'w-full h-full bg-surface border-t lg:border-t-0 lg:border-l border-border',
        'flex flex-col justify-center px-6 py-6 sm:px-10 lg:px-12 xl:px-14',
        'overflow-y-auto lg:overflow-hidden',
        className
      )}
    >
      {/* Centered Main Form Container */}
      <div className="w-full max-w-[360px] sm:max-w-[380px] mx-auto space-y-4">
        <AuthHeader title={config.title} />

        <SocialLogin />

        <AuthDivider />

        <AuthForm mode={mode} />

        <AuthFooter mode={mode} />
      </div>
    </div>
  );
}
