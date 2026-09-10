'use client';

import React from 'react';
import Link from 'next/link';
import { LogoMark } from '@/components/ui/logo';
import { AUTH_CONFIG } from '@/config/auth';
import { cn } from '@/lib/utils';

import { ThemeToggle } from '@/components/ui/theme-toggle';

export interface AuthHeaderProps {
  title: string;
  className?: string;
}

export function AuthHeader({
  title,
  className,
}: AuthHeaderProps) {
  return (
    <header className={cn('space-y-4 text-left', className)}>
      <div className="flex items-center justify-between">
        <Link
          href={AUTH_CONFIG.brand.homeUrl}
          className="group inline-flex items-center gap-2.5 transition-transform duration-150 active:scale-95"
          aria-label={`${AUTH_CONFIG.brand.name} home`}
        >
          <LogoMark size={28} className="transition-opacity group-hover:opacity-90" />
          <span className="text-base font-bold tracking-tight text-fg font-sans">
            {AUTH_CONFIG.brand.name}
          </span>
        </Link>
        <ThemeToggle />
      </div>

      <div>
        <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-fg leading-tight font-sans">
          {title}
        </h1>
      </div>
    </header>
  );
}
