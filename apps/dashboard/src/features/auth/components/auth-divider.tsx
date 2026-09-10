'use client';

import React from 'react';
import { AUTH_CONFIG } from '@/config/auth';
import { cn } from '@/lib/utils';

export interface AuthDividerProps {
  label?: string;
  className?: string;
}

export function AuthDivider({
  label = AUTH_CONFIG.dividerText,
  className,
}: AuthDividerProps) {
  return (
    <div className={cn('relative my-2.5 flex items-center justify-center', className)}>
      <div className="absolute inset-0 flex items-center" aria-hidden="true">
        <div className="w-full border-t border-border" />
      </div>
      <div className="relative flex justify-center bg-surface px-2.5">
        <span className="text-[10px] font-mono uppercase tracking-wider text-fg-muted font-medium">
          {label}
        </span>
      </div>
    </div>
  );
}
