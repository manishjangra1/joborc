import React from 'react';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean;
  mono?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ invalid = false, mono = false, disabled = false, className, style, rows = 3, ...rest }, ref) => {
    const baseStyle: React.CSSProperties = {
      display: 'inline-flex',
      width: '100%',
      padding: 'var(--jobinn-space-2, 8px) var(--jobinn-space-3, 12px)',
      backgroundColor: 'var(--jobinn-control-bg)',
      color: 'var(--jobinn-color-fg)',
      fontFamily: mono ? 'var(--jobinn-font-mono)' : 'var(--jobinn-font-sans)',
      fontFeatureSettings: mono ? 'var(--jobinn-font-feature-tabular)' : undefined,
      fontSize: 'var(--jobinn-text-body-sm-font-size, 0.875rem)',
      border: invalid
        ? '1px solid var(--jobinn-color-danger)'
        : '1px solid var(--jobinn-color-border-strong)',
      borderRadius: 'var(--jobinn-radius-md, 8px)',
      outline: 'none',
      boxSizing: 'border-box',
      cursor: disabled ? 'not-allowed' : 'text',
      opacity: disabled ? 0.6 : 1,
      resize: 'vertical',
      ...style,
    };

    return (
      <textarea
        ref={ref}
        rows={rows}
        disabled={disabled}
        aria-invalid={invalid ? true : undefined}
        className={className}
        style={baseStyle}
        {...rest}
      />
    );
  }
);

Textarea.displayName = 'Textarea';
