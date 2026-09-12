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
    ref
  ) => {
    const errorId = error ? `${id}-error` : undefined;
    const helperId = helperText ? `${id}-helper` : undefined;

    return (
      <div className={cn('space-y-1.5 text-left w-full', containerClassName)}>
        <div className="flex items-center justify-between">
          <label
            htmlFor={id}
            className="text-xs font-mono font-medium text-neutral-800 dark:text-neutral-200 block select-none"
          >
            {label}
            {required && <span className="text-danger ml-0.5" aria-hidden="true">*</span>}
          </label>
          {rightAction && <div className="text-xs">{rightAction}</div>}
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
            'h-9 w-full rounded border px-3 text-xs sm:text-sm font-sans transition-all',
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

        {error ? (
          <p
            id={errorId}
            role="alert"
            className="flex items-center gap-1 text-[11px] font-mono font-medium text-danger pt-0.5"
          >
            <AlertCircle className="h-3 w-3 shrink-0" />
            <span>{error}</span>
          </p>
        ) : helperText ? (
          <p
            id={helperId}
            className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400 leading-tight pt-0.5"
          >
            {helperText}
          </p>
        ) : null}
      </div>
    );
  }
);

FormField.displayName = 'FormField';
