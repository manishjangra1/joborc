'use client';

import React from 'react';
import { cn } from '@/lib/utils';

export interface AuthHeaderProps {
  title: string;
  subtitle: string;
  className?: string;
}

export function AuthHeader({
  title,
  subtitle,
  className,
}: AuthHeaderProps) {
  return (
    <header className={cn('space-y-1 text-left', className)}>
      <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-neutral-900 dark:text-white font-sans">
        {title}
      </h1>

      <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed font-sans">
        {subtitle}
      </p>
    </header>
  );
}
