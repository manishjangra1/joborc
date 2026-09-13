'use client';

import React from 'react';
import Link from 'next/link';
import { AUTH_CONFIG } from '@/config/auth';
import { cn } from '@/lib/utils';

export interface AuthFooterProps {
  mode: 'login' | 'signup';
  className?: string;
}

export function AuthFooter({ mode, className }: AuthFooterProps) {
  const isLogin = mode === 'login';
  const config = isLogin ? AUTH_CONFIG.login : AUTH_CONFIG.signup;

  return (
    <footer className={cn('flex flex-col items-center gap-2 text-center select-none pt-1', className)}>
      <div className="flex items-center gap-1.5 text-xs text-neutral-600 dark:text-neutral-400 font-sans">
        <span>{config.switchPrompt}</span>
        <Link
          href={config.switchHref}
          className="font-semibold text-neutral-900 dark:text-white hover:underline transition-all underline-offset-4"
        >
          {config.switchAction} &rarr;
        </Link>
      </div>

      {isLogin && (
        <p className="text-[10px] text-neutral-400 dark:text-neutral-500 font-sans leading-relaxed max-w-sm">
          By continuing, you agree to JobOrc’s{' '}
          <Link
            href={AUTH_CONFIG.legal.termsUrl}
            className="text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200 underline decoration-neutral-300 dark:decoration-neutral-700 underline-offset-2 transition-colors"
          >
            {AUTH_CONFIG.legal.termsLabel}
          </Link>{' '}
          &amp;{' '}
          <Link
            href={AUTH_CONFIG.legal.privacyUrl}
            className="text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200 underline decoration-neutral-300 dark:decoration-neutral-700 underline-offset-2 transition-colors"
          >
            {AUTH_CONFIG.legal.privacyLabel}
          </Link>
          .
        </p>
      )}
    </footer>
  );
}
