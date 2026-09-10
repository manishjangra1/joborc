import React from 'react';
import { Icon } from '../icons/Icon.js';
import { Button } from '../primitives/Button.js';

export interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  className?: string;
  style?: React.CSSProperties;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = 'Failed to load data',
  message,
  onRetry,
  className,
  style,
}) => {
  return (
    <div
      role="alert"
      className={className}
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 'var(--jobinn-space-8, 32px) var(--jobinn-space-4, 16px)',
        textAlign: 'center',
        backgroundColor: 'var(--jobinn-color-job-failed)',
        border: '1px solid var(--jobinn-color-danger)',
        borderRadius: 'var(--jobinn-radius-md, 8px)',
        fontFamily: 'var(--jobinn-font-sans)',
        ...style,
      }}
    >
      <div style={{ color: 'var(--jobinn-color-danger)', marginBottom: 'var(--jobinn-space-2, 8px)' }}>
        <Icon name="alert" size="lg" decorative={true} />
      </div>
      <h4
        style={{
          margin: '0 0 var(--jobinn-space-1, 4px) 0',
          fontSize: '1rem',
          fontWeight: '600',
          color: 'var(--jobinn-color-job-failed-fg)',
        }}
      >
        {title}
      </h4>
      <p
        style={{
          margin: '0 0 var(--jobinn-space-4, 16px) 0',
          fontSize: '0.875rem',
          color: 'var(--jobinn-color-job-failed-fg)',
          maxWidth: '480px',
        }}
      >
        {message}
      </p>
      {onRetry && (
        <Button variant="secondary" size="sm" icon="refresh" onClick={onRetry}>
          Retry
        </Button>
      )}
    </div>
  );
};
