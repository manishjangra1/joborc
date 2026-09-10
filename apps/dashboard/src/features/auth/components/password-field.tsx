'use client';

import React, { forwardRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import { Input } from '@/components/ui/input';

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
      <div className={cn('w-full space-y-1 text-left', containerClassName)}>
        <div className="flex items-center justify-between">
          <label htmlFor={id} className="block text-xs font-medium text-fg">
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
          <Input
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
            className={cn('pr-10', className)}
            {...props}
          />

          <button
            type="button"
            tabIndex={-1}
            onClick={() => setShowPassword((prev) => !prev)}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-[var(--jobinn-radius-sm)] p-1.5 text-fg-muted transition-colors hover:text-fg focus:outline-none focus-visible:ring-2 focus-visible:ring-fg"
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
          <p role="status" className="pt-0.5 font-mono text-[11px] font-medium text-warning">
            Caps Lock is ON
          </p>
        ) : null}

        {error ? (
          <p
            id={errorId}
            role="alert"
            className="flex items-center gap-1 pt-0.5 text-xs font-medium text-danger"
          >
            <AlertCircle className="h-3 w-3 shrink-0" />
            <span>{error}</span>
          </p>
        ) : helperText ? (
          <p id={helperId} className="pt-0.5 text-xs text-fg-muted">
            {helperText}
          </p>
        ) : null}
      </div>
    );
  },
);

PasswordField.displayName = 'PasswordField';
