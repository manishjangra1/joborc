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
    ref,
  ) => {
    const [showPassword, setShowPassword] = useState(false);
    const [capsLockActive, setCapsLockActive] = useState(false);

    const errorId = error ? `${id}-error` : undefined;
    const helperId = helperText ? `${id}-helper` : undefined;

    const handleKeyEvent = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.getModifierState) {
        setCapsLockActive(e.getModifierState('CapsLock'));
      }
    };

    return (
      <div className={cn('w-full space-y-1.5 text-left', containerClassName)}>
        <div className="flex items-center justify-between">
          <label htmlFor={id} className="block text-xs font-mono font-medium text-neutral-800 dark:text-neutral-200 select-none">
            {label}
            {required ? (
              <span className="ml-0.5 text-danger" aria-hidden="true">
                *
              </span>
            ) : null}
          </label>
          {rightAction ? <div className="text-xs">{rightAction}</div> : null}
        </div>

        <div className="relative">
          <input
            ref={ref}
            id={id}
            name={id}
            type={showPassword ? 'text' : 'password'}
            disabled={disabled}
            required={required}
            onKeyDown={handleKeyEvent}
            onKeyUp={handleKeyEvent}
            onBlur={() => setCapsLockActive(false)}
            aria-invalid={!!error}
            aria-describedby={errorId || helperId}
            className={cn(
              'h-9 w-full rounded border px-3 pr-9 text-xs sm:text-sm font-sans transition-all',
              'border-neutral-300 dark:border-neutral-700 bg-neutral-50/50 dark:bg-[#141414]',
              'text-neutral-900 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-500',
              'hover:border-neutral-400 dark:hover:border-neutral-500',
              'focus:outline-none focus:border-neutral-900 dark:focus:border-white focus:bg-white dark:focus:bg-[#181818] focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white',
              'disabled:cursor-not-allowed disabled:opacity-60',
              error && 'border-danger dark:border-danger focus:border-danger dark:focus:border-danger focus:ring-danger',
              className
            )}
            {...props}
          />

          <button
            type="button"
            tabIndex={-1}
            onClick={() => setShowPassword((prev) => !prev)}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-neutral-900 dark:focus-visible:ring-white cursor-pointer"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? (
              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>

        {capsLockActive ? (
          <p role="status" className="pt-0.5 font-mono text-[10px] font-medium text-warning">
            Caps Lock is ON
          </p>
        ) : null}

        {error ? (
          <p
            id={errorId}
            role="alert"
            className="flex items-center gap-1 pt-0.5 text-[11px] font-mono font-medium text-danger"
          >
            <AlertCircle className="h-3 w-3 shrink-0" />
            <span>{error}</span>
          </p>
        ) : helperText ? (
          <p id={helperId} className="pt-0.5 text-[11px] font-mono text-neutral-500 dark:text-neutral-400">
            {helperText}
          </p>
        ) : null}
      </div>
    );
  },
);

PasswordField.displayName = 'PasswordField';
