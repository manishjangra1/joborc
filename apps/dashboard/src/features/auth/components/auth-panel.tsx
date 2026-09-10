'use client';

import React from 'react';
import { useSearchParams } from 'next/navigation';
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
  const searchParams = useSearchParams();
  const errorParam = searchParams.get('error');

  const handleProviderSelect = (providerId: string) => {
    // Navigate directly to OAuth authorization endpoint
    window.location.href = `/api/proxy/auth/oauth/${providerId}`;
  };

  const getErrorMessage = (err: string | null) => {
    if (!err) return null;
    if (err.includes('oauth_not_configured')) {
      const provider = err.split('_')[0];
      return `${provider.toUpperCase()} OAuth credentials (${provider.toUpperCase()}_CLIENT_ID) are not configured in .env yet.`;
    }
    if (err === 'oauth_missing_code') return 'OAuth callback did not receive an authorization code.';
    if (err === 'sso_failed') return 'Single sign-on failed. Please try again or use email.';
    return err;
  };

  const errorMessage = getErrorMessage(errorParam);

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

        {errorMessage && (
          <div className="rounded-lg border border-warning/30 bg-warning/10 p-2.5 text-xs text-warning font-medium">
            {errorMessage}
          </div>
        )}

        <SocialLogin onProviderSelect={handleProviderSelect} />

        <AuthDivider />

        <AuthForm mode={mode} />

        <AuthFooter mode={mode} />
      </div>
    </div>
  );
}
