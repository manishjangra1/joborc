'use client';

import React, { forwardRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';

export interface PasswordFieldProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string;
  id: string;
  error?: string;
  helperText?: string;
  rightAction?: React.ReactNode;
  containerClassName?: string;
}

export const PasswordField = forwardRef<HTMLInputElement, PasswordFieldProps>(
  (
    {
      label,
      id,
      error,
      helperText,
      rightAction,
      className,
      containerClassName,
      disabled,
      required,
      ...props
    },
    ref
  ) => {
    const [showPassword, setShowPassword] = useState(false);
    const [capsLockActive, setCapsLockActive] = useState(false);

    const errorId = error ? `${id}-error` : undefined;
    const helperId = helperText ? `${id}-helper` : undefined;

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.getModifierState) {
        setCapsLockActive(e.getModifierState('CapsLock'));
      }
    };

    const handleKeyUp = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.getModifierState) {
        setCapsLockActive(e.getModifierState('CapsLock'));
      }
    };

    return (
      <div className={cn('space-y-1 text-left w-full', containerClassName)}>
        <div className="flex items-center justify-between">
          <label
            htmlFor={id}
            className="text-[13px] font-medium text-fg tracking-tight block select-none font-sans"
          >
            {label}
            {required && <span className="text-danger ml-0.5" aria-hidden="true">*</span>}
          </label>
          {rightAction && <div className="text-xs">{rightAction}</div>}
        </div>

        <div className="relative">
          <input
            ref={ref}
            id={id}
            name={id}
            type={showPassword ? 'text' : 'password'}
            disabled={disabled}
            onKeyDown={handleKeyDown}
            onKeyUp={handleKeyUp}
            onBlur={() => setCapsLockActive(false)}
            aria-invalid={!!error}
            aria-describedby={errorId || helperId}
            className={cn(
              'h-[42px] w-full rounded-[10px] border bg-surface pl-3.5 pr-10 py-2 text-[14px] text-fg shadow-[0_1px_2px_rgba(0,0,0,0.02)] transition-colors duration-150',
              'placeholder:text-fg-muted/60 font-sans',
              'focus:outline-none focus:ring-2 focus:ring-fg focus:border-fg',
              'disabled:cursor-not-allowed disabled:bg-surface-elevated/40 disabled:opacity-60',
              error
                ? 'border-danger focus:border-danger focus:ring-danger/30'
                : 'border-border hover:border-border-strong',
              className
            )}
            {...props}
          />

          <button
            type="button"
            tabIndex={-1}
            onClick={() => setShowPassword((prev) => !prev)}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-fg-muted hover:text-fg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-fg rounded-[4px]"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? (
              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>

        {capsLockActive && (
          <p
            role="status"
            className="flex items-center gap-1.5 text-[11px] font-medium text-warning font-mono pt-0.5 animate-in fade-in duration-100"
          >
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-warning animate-pulse" />
            <span>Caps Lock is ON</span>
          </p>
        )}

        {error ? (
          <p
            id={errorId}
            role="alert"
            className="flex items-center gap-1 text-[12px] font-medium text-danger pt-0.5 animate-in fade-in-50 duration-150 font-sans"
          >
            <AlertCircle className="h-3 w-3 shrink-0" />
            <span>{error}</span>
          </p>
        ) : helperText ? (
          <p
            id={helperId}
            className="text-[11px] text-fg-muted leading-tight pt-0.5 font-sans"
          >
            {helperText}
          </p>
        ) : null}
      </div>
    );
  }
);

PasswordField.displayName = 'PasswordField';
