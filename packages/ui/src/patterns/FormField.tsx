import React from 'react';

export interface FormFieldProps {
  label: React.ReactNode;
  id?: string;
  required?: boolean;
  error?: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

export const FormField: React.FC<FormFieldProps> = ({
  label,
  id,
  required = false,
  error,
  hint,
  children,
  className,
  style,
}) => {
  return (
    <div
      className={className}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--jobinn-space-1, 4px)',
        fontFamily: 'var(--jobinn-font-sans)',
        ...style,
      }}
    >
      <label
        htmlFor={id}
        style={{
          fontSize: '0.875rem',
          fontWeight: '500',
          color: 'var(--jobinn-color-fg)',
        }}
      >
        {label}
        {required && (
          <span style={{ color: 'var(--jobinn-color-danger)', marginLeft: '4px' }}>*</span>
        )}
      </label>
      {children}
      {hint && !error && (
        <span style={{ fontSize: '0.75rem', color: 'var(--jobinn-color-fg-muted)' }}>
          {hint}
        </span>
      )}
      {error && (
        <span
          role="alert"
          style={{ fontSize: '0.75rem', color: 'var(--jobinn-color-danger)', fontWeight: '500' }}
        >
          {error}
        </span>
      )}
    </div>
  );
};
