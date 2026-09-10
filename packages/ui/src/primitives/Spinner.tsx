import React from 'react';

export interface SpinnerProps extends React.HTMLAttributes<HTMLDivElement> {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  color?: 'inherit' | 'accent' | 'fg' | 'fg-muted';
  label?: string;
}

const sizeMap = {
  xs: 12,
  sm: 16,
  md: 20,
  lg: 24,
};

const colorMap = {
  inherit: 'currentColor',
  accent: 'var(--jobinn-color-accent)',
  fg: 'var(--jobinn-color-fg)',
  'fg-muted': 'var(--jobinn-color-fg-muted)',
};

export const Spinner: React.FC<SpinnerProps> = ({
  size = 'md',
  color = 'inherit',
  label = 'Loading...',
  className,
  style,
  ...rest
}) => {
  const dimension = sizeMap[size];
  const resolvedColor = colorMap[color];

  return (
    <div
      role="status"
      aria-label={label}
      className={className}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: dimension,
        height: dimension,
        ...style,
      }}
      {...rest}
    >
      <svg
        width={dimension}
        height={dimension}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{
          animation: 'jobinn-spin var(--jobinn-motion-duration-slow, 350ms) linear infinite',
        }}
      >
        <circle
          cx="12"
          cy="12"
          r="10"
          stroke={resolvedColor}
          strokeWidth="3"
          strokeOpacity="0.25"
        />
        <path
          d="M12 2a10 10 0 0 1 10 10"
          stroke={resolvedColor}
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
};
