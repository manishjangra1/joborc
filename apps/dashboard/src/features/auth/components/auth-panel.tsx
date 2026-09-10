'use client';

import React from 'react';
import { useSearchParams } from 'next/navigation';
import { cn } from '@/lib/utils';
import { AuthHeader } from './auth-header';
import { AuthForm } from './auth-form';
import { AuthFooter } from './auth-footer';
import { MagicLinkForm } from './magic-link-form';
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
  const [useMagicLink, setUseMagicLink] = React.useState(false);

  return (
    <div
      className={cn(
        'w-full h-full bg-surface border-t lg:border-t-0 lg:border-l border-border',
        'flex flex-col justify-center px-6 py-6 sm:px-10 lg:px-12 xl:px-14',
        'overflow-y-auto',
        className,
      )}
    >
      <div className="w-full max-w-[360px] sm:max-w-[380px] mx-auto space-y-4">
        <AuthHeader title={config.title} />

        {errorParam && (
          <div className="rounded-[var(--jobinn-radius-sm)] border border-danger/30 bg-danger/5 p-2.5 text-xs text-danger font-medium">
            {errorParam}
          </div>
        )}

        {isLogin && useMagicLink ? (
          <MagicLinkForm onBack={() => setUseMagicLink(false)} />
        ) : (
          <>
            <AuthForm mode={mode} />
            {isLogin && (
              <button
                type="button"
                onClick={() => setUseMagicLink(true)}
                className="w-full text-center text-sm text-fg-secondary hover:text-fg underline-offset-2 hover:underline"
              >
                Sign in with magic link
              </button>
            )}
          </>
        )}

        <AuthFooter mode={mode} />
      </div>
    </div>
  );
}
