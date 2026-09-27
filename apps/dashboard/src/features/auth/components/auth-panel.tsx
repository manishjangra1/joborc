'use client';

import React from 'react';
import { useSearchParams } from 'next/navigation';
import { AuthHeader } from './auth-header';
import { AuthForm } from './auth-form';
import { AuthFooter } from './auth-footer';
import { MagicLinkForm } from './magic-link-form';
import { SocialLogin } from './social-login';
import { AuthSurface } from './auth-surface';
import { AuthAlert } from './auth-alert';
import { AUTH_CONFIG } from '@/config/auth';

export interface AuthPanelProps {
  mode: 'login' | 'signup';
}

const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  oauth_not_configured:
    'Social sign-in is not configured on this server. Sign in with email, or ask an operator to set OAuth credentials.',
  oauth_authentication_failed:
    'OAuth sign-in could not be completed. Try again or sign in with email.',
  unknown_provider: 'The selected OAuth provider is not supported.',
};

export function AuthPanel({ mode }: AuthPanelProps) {
  const isLogin = mode === 'login';
  const config = isLogin ? AUTH_CONFIG.login : AUTH_CONFIG.signup;
  const searchParams = useSearchParams();
  const errorParam = searchParams.get('error');
  const [useMagicLink, setUseMagicLink] = React.useState(false);

  const displayError = errorParam
    ? OAUTH_ERROR_MESSAGES[errorParam] ||
      `Authentication error: ${errorParam.replace(/_/g, ' ')}`
    : null;

  return (
    <AuthSurface
      eyebrow={config.eyebrow}
      footer={<AuthFooter mode={mode} />}
    >
      {displayError ? (
        <AuthAlert tone="danger" className="mb-5">
          {displayError}
        </AuthAlert>
      ) : null}

      <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-2 md:gap-8">
        <div className="space-y-4">
          <AuthHeader title={config.title} subtitle={config.subtitle} />

          {isLogin && useMagicLink ? (
            <MagicLinkForm onBack={() => setUseMagicLink(false)} />
          ) : (
            <>
              <AuthForm mode={mode} />
              {isLogin ? (
                <div className="pt-0.5 text-center">
                  <button
                    type="button"
                    onClick={() => setUseMagicLink(true)}
                    className="cursor-pointer font-mono text-[11px] text-fg-muted underline decoration-border underline-offset-2 transition-colors hover:text-fg"
                  >
                    {AUTH_CONFIG.login.magicLinkLabel}
                  </button>
                </div>
              ) : null}
            </>
          )}
        </div>

        <div className="flex h-full flex-col justify-center border-t border-border pt-5 md:border-l md:border-t-0 md:pl-8 md:pt-0">
          <p className="mb-3 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-fg-muted md:sr-only">
            Or continue with
          </p>
          <SocialLogin />
        </div>
      </div>
    </AuthSurface>
  );
}
