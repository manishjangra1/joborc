'use client';

import React, { forwardRef } from 'react';
import { cn } from '@/lib/utils';
import { AlertCircle } from 'lucide-react';

export interface FormFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  id: string;
  error?: string;
  helperText?: string;
  rightAction?: React.ReactNode;
  containerClassName?: string;
}

const inputClasses =
  'h-10 w-full rounded-[var(--joborc-radius-sm)] border border-border bg-surface-elevated px-3 text-sm text-fg placeholder:text-fg-muted transition-colors hover:border-border-strong focus:border-brand focus:bg-surface focus:outline-none focus:ring-2 focus:ring-focus focus:ring-offset-0 disabled:cursor-not-allowed disabled:opacity-60';

export const FormField = forwardRef<HTMLInputElement, FormFieldProps>(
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
      type = 'text',
      ...props
    },
    ref,
  ) => {
    const errorId = error ? `${id}-error` : undefined;
    const helperId = helperText ? `${id}-helper` : undefined;

    return (
      <div className={cn('w-full space-y-1.5 text-left', containerClassName)}>
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor={id}
            className="block select-none font-mono text-xs font-medium text-fg"
          >
            {label}
            {required ? (
              <span className="ml-0.5 text-danger" aria-hidden="true">
                *
              </span>
            ) : null}
          </label>
          {rightAction ? <div className="text-xs">{rightAction}</div> : null}
        </div>

        <input
          ref={ref}
          id={id}
          name={id}
          type={type}
          disabled={disabled}
          required={required}
          aria-invalid={!!error}
          aria-describedby={errorId || helperId}
          className={cn(
            inputClasses,
            error &&
              'border-danger focus:border-danger focus:ring-danger',
            className,
          )}
          {...props}
        />

        {error ? (
          <p
            id={errorId}
            role="alert"
            className="flex items-center gap-1 pt-0.5 font-mono text-[11px] font-medium text-danger"
          >
            <AlertCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </p>
        ) : helperText ? (
          <p
            id={helperId}
            className="pt-0.5 font-mono text-[11px] leading-tight text-fg-muted"
          >
            {helperText}
          </p>
        ) : null}
      </div>
    );
  },
);

FormField.displayName = 'FormField';

export { inputClasses as authInputClasses };
