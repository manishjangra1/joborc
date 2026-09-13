'use client';

import * as React from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
}

export function Drawer({
  open,
  onClose,
  title,
  description,
  children,
  className,
  size = 'lg',
}: DrawerProps) {
  React.useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  // Lock body scroll when drawer is open
  React.useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  if (!open) return null;

  const sizeClasses = {
    sm: 'sm:max-w-md',
    md: 'sm:max-w-lg',
    lg: 'sm:max-w-xl md:max-w-2xl',
    xl: 'sm:max-w-2xl md:max-w-3xl lg:max-w-4xl',
    full: 'sm:max-w-full',
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden" role="dialog" aria-modal="true">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[var(--joborc-color-backdrop)] backdrop-blur-[8px] transition-opacity duration-200"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="fixed inset-y-0 right-0 flex max-w-full pl-10">
        <div
          className={cn(
            'flex w-screen flex-col border-l border-border bg-surface text-fg shadow-2xl transition-transform duration-200 ease-in-out',
            sizeClasses[size],
            className,
          )}
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-border/80 px-5 py-3.5 bg-surface-elevated/30">
            <div className="min-w-0 pr-2">
              {title ? (
                <div className="text-sm font-semibold text-fg tracking-tight">{title}</div>
              ) : null}
              {description ? (
                <p className="text-xs text-fg-muted truncate">{description}</p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded p-1 text-fg-muted hover:bg-surface-elevated hover:text-fg transition-colors"
              aria-label="Close panel"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-5 space-y-5">{children}</div>
        </div>
      </div>
    </div>
  );
}
