import React from 'react';

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  width?: string | number;
  height?: string | number;
}

export const Skeleton: React.FC<SkeletonProps> = ({
  width = '100%',
  height = 'var(--jobinn-space-5)',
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
        backgroundColor: 'var(--jobinn-color-bg-muted)',
        borderRadius: 'var(--jobinn-radius-sm)',
        opacity: 0.8,
        animation: `jobinn-pulse var(--jobinn-motion-duration-slow) var(--jobinn-motion-ease-standard) infinite alternate`,
        ...style,
      }}
      {...rest}
    />
  );
};
