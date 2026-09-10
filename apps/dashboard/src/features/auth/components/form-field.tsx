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
            type={type}
            disabled={disabled}
            aria-invalid={!!error}
            aria-describedby={errorId || helperId}
            className={cn(
              'h-[42px] w-full rounded-[10px] border bg-surface px-3.5 py-2 text-[14px] text-fg shadow-[0_1px_2px_rgba(0,0,0,0.02)] transition-colors duration-150',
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
        </div>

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
            className="text-[12px] text-fg-muted leading-tight pt-0.5 font-sans"
          >
            {helperText}
          </p>
        ) : null}
      </div>
    );
  }
);

FormField.displayName = 'FormField';
