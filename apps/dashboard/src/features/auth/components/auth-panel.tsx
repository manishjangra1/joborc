'use client';

import React from 'react';
import { useSearchParams } from 'next/navigation';
import { cn } from '@/lib/utils';
import { AuthHeader } from './auth-header';
import { AuthForm } from './auth-form';
import { AuthFooter } from './auth-footer';
import { MagicLinkForm } from './magic-link-form';
import { SocialLogin } from './social-login';
import { AUTH_CONFIG } from '@/config/auth';
import { AlertCircle } from 'lucide-react';

export interface AuthPanelProps {
  mode: 'login' | 'signup';
  className?: string;
}

const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  oauth_not_configured:
    'GitHub / Social OAuth is not configured on this server. Please set GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET in your environment (or ALLOW_DEMO_OAUTH=true for demo mode), or sign in with your work email below.',
  oauth_authentication_failed:
    'OAuth sign-in could not be completed with the provider. Please try again or sign in with your work email.',
  unknown_provider:
    'The selected OAuth provider is not supported.',
};

export function AuthPanel({ mode, className }: AuthPanelProps) {
  const isLogin = mode === 'login';
  const config = isLogin ? AUTH_CONFIG.login : AUTH_CONFIG.signup;
  const searchParams = useSearchParams();
  const errorParam = searchParams.get('error');
  const [useMagicLink, setUseMagicLink] = React.useState(false);

  const displayError = errorParam ? (OAUTH_ERROR_MESSAGES[errorParam] || `Authentication error: ${errorParam.replace(/_/g, ' ')}`) : null;

  return (
    <div
      className={cn(
        'w-full max-w-[700px] mx-auto rounded border border-neutral-900 dark:border-neutral-700 bg-white dark:bg-[#0A0A0A] shadow-sm overflow-hidden text-neutral-900 dark:text-[#FAFAF8]',
        className,
      )}
    >
      {/* Top Chrome Header Strip matching Homepage Panels */}
      <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 bg-neutral-100 dark:bg-[#141414] px-4 py-2 text-xs font-mono">
        <div className="flex items-center gap-2">
          <span className="text-brand font-bold text-[11px]">&gt;_</span>
          <span className="font-semibold text-neutral-900 dark:text-white text-[11px] tracking-wider uppercase">
            {config.eyebrow}
          </span>
        </div>
      </div>

      {/* Card Body - Dual Pane (Form on Left, Centered OAuth on Right) */}
      <div className="p-5 sm:p-6 bg-white dark:bg-[#0A0A0A]">
        {displayError && (
          <div className="mb-4 flex items-start gap-1.5 rounded border border-danger/40 bg-danger/10 p-2.5 text-xs font-mono text-danger">
            <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
            <span>{displayError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 items-stretch">
          {/* Left Column: Primary Credentials Form */}
          <div className="space-y-3.5">
            <AuthHeader
              title={config.title}
              subtitle={config.subtitle}
            />

            {isLogin && useMagicLink ? (
              <MagicLinkForm onBack={() => setUseMagicLink(false)} />
            ) : (
              <>
                <AuthForm mode={mode} />
                {isLogin && (
                  <div className="pt-0.5 text-center">
                    <button
                      type="button"
                      onClick={() => setUseMagicLink(true)}
                      className="text-[11px] font-mono text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white underline underline-offset-2 transition-colors cursor-pointer"
                    >
                      Sign in with magic link
                    </button>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Right Column: Vertically Centered OAuth */}
          <div className="md:border-l md:border-neutral-200 md:dark:border-neutral-800 md:pl-8 flex flex-col justify-center h-full pt-4 md:pt-0 border-t border-neutral-200 dark:border-neutral-800 md:border-t-0">
            <SocialLogin />
          </div>
        </div>

        {/* Bottom Switch Links & Legal */}
        <div className="border-t border-neutral-200 dark:border-neutral-800 mt-5 pt-3">
          <AuthFooter mode={mode} />
        </div>
      </div>
    </div>
  );
}
