import React from 'react';
import { Card } from './Card.js';

export interface MetricCardProps {
  label: React.ReactNode;
  value: React.ReactNode;
  hint?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  label,
  value,
  hint,
  className,
  style,
}) => {
  return (
    <Card
      className={className}
      style={{
        padding: 'var(--joborc-space-4)',
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--joborc-space-2)',
        borderRadius: 'var(--joborc-radius-sm)',
        ...style,
      }}
    >
      <div
        style={{
          fontSize: '0.875rem',
          color: 'var(--joborc-color-fg-secondary)',
        }}
      >
        {label}
      </div>
      <div
        style={{
          fontSize: '1.5rem',
          fontWeight: 600,
          letterSpacing: '-0.02em',
          color: 'var(--joborc-color-fg)',
          fontFeatureSettings: 'var(--joborc-font-feature-tabular)',
        }}
      >
        {value}
      </div>
      {hint != null ? (
        <div
          style={{
            fontSize: '0.75rem',
            color: 'var(--joborc-color-fg-muted)',
          }}
        >
          {hint}
        </div>
      ) : null}
    </Card>
  );
};
