import React from 'react';

export interface ProgressProps {
  value?: number; // 0 to 100, undefined for indeterminate
  label?: string;
  tone?: 'accent' | 'success' | 'danger' | 'warning';
  className?: string;
  style?: React.CSSProperties;
}

export const Progress: React.FC<ProgressProps> = ({
  value,
  label,
  tone = 'accent',
  className,
  style,
}) => {
  const isIndeterminate = typeof value !== 'number';
  const clampedValue = isIndeterminate ? 0 : Math.min(100, Math.max(0, value));

  const toneColorMap = {
    accent: 'var(--jobinn-color-accent)',
    success: 'var(--jobinn-color-success)',
    danger: 'var(--jobinn-color-danger)',
    warning: 'var(--jobinn-color-warning)',
  };

  return (
    <div
      className={className}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '4px',
        width: '100%',
        fontFamily: 'var(--jobinn-font-sans)',
        ...style,
      }}
    >
      {label && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: '0.75rem',
            color: 'var(--jobinn-color-fg-muted)',
          }}
        >
          <span>{label}</span>
          {!isIndeterminate && (
            <span style={{ fontVariantNumeric: 'tabular-nums' }}>{clampedValue}%</span>
          )}
        </div>
      )}
      <div
        role="progressbar"
        aria-valuenow={isIndeterminate ? undefined : clampedValue}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label || 'Progress'}
        style={{
          width: '100%',
          height: '6px',
          backgroundColor: 'var(--jobinn-color-bg-muted)',
          borderRadius: 'var(--jobinn-radius-full, 9999px)',
          overflow: 'hidden',
          position: 'relative',
        }}
      >
        <div
          style={{
            height: '100%',
            backgroundColor: toneColorMap[tone],
            width: isIndeterminate ? '40%' : `${clampedValue}%`,
            borderRadius: 'inherit',
            transition: isIndeterminate
              ? undefined
              : 'width var(--jobinn-motion-duration-normal) var(--jobinn-motion-ease-feedback)',
            animation: isIndeterminate
              ? 'jobinn-indeterminate 1.5s infinite linear'
              : undefined,
          }}
        />
      </div>
    </div>
  );
};
