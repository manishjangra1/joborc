import React from 'react';

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  width?: string | number;
  height?: string | number;
}

export const Skeleton: React.FC<SkeletonProps> = ({
  width = '100%',
  height = 'var(--joborc-space-5)',
  className,
  style,
  ...rest
}) => {
  return (
    <div
      className={className}
      aria-hidden
      style={{
        width,
        height,
        backgroundColor: 'var(--joborc-color-bg-muted)',
        borderRadius: 'var(--joborc-radius-sm)',
        opacity: 0.8,
        animation: `joborc-pulse var(--joborc-motion-duration-slow) var(--joborc-motion-ease-standard) infinite alternate`,
        ...style,
      }}
      {...rest}
    />
  );
};
