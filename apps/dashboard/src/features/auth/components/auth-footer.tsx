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
    <footer className={cn('space-y-1.5 text-center select-none pt-1', className)}>
      <p className="text-[12px] text-fg-secondary font-sans">
        {config.switchPrompt}{' '}
        <Link
          href={config.switchHref}
          className="font-medium text-fg hover:underline transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-fg rounded-[2px]"
        >
          {config.switchAction}
        </Link>
      </p>

      <p className="text-[11px] text-fg-muted font-sans leading-tight">
        By continuing, you agree to Jobinn’s{' '}
        <Link
          href={AUTH_CONFIG.legal.termsUrl}
          className="text-fg-secondary underline underline-offset-2 hover:text-fg transition-colors"
        >
          {AUTH_CONFIG.legal.termsLabel}
        </Link>{' '}
        and{' '}
        <Link
          href={AUTH_CONFIG.legal.privacyUrl}
          className="text-fg-secondary underline underline-offset-2 hover:text-fg transition-colors"
        >
          {AUTH_CONFIG.legal.privacyLabel}
        </Link>
        .
      </p>
    </footer>
  );
}
