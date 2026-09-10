'use client';

import React from 'react';
import Link from 'next/link';
import { LogoMark } from '@/components/ui/logo';
import { AUTH_CONFIG } from '@/config/auth';
import { cn } from '@/lib/utils';

export interface AuthHeaderProps {
  eyebrow?: string;
  title: string;
  description: string;
  className?: string;
}

export function AuthHeader({
  eyebrow = AUTH_CONFIG.brand.tagline,
  title,
  description,
  className,
}: AuthHeaderProps) {
  return (
    <header className={cn('space-y-4', className)}>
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
      </div>

      <div className="space-y-1.5 pt-2">
        {eyebrow && (
          <p className="text-[11px] font-semibold tracking-wider uppercase text-fg-muted font-mono">
            {eyebrow}
          </p>
        )}
        <h1 className="text-[32px] sm:text-[36px] font-bold tracking-tight text-fg leading-[1.15] font-sans">
          {title}
        </h1>
        <p className="text-base text-fg-secondary leading-relaxed font-sans pt-0.5">
          {description}
        </p>
      </div>
    </header>
  );
}
