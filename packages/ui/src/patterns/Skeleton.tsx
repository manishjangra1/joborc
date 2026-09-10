import React from 'react';

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  width?: string | number;
  height?: string | number;
  rounded?: boolean;
}

export const Skeleton: React.FC<SkeletonProps> = ({
  width = '100%',
  height = '20px',
  rounded = false,
  className,
  style,
  ...rest
}) => {
  return (
    <div
      className={className}
      style={{
        width,
        height,
        backgroundColor: 'var(--jobinn-color-bg-muted)',
        borderRadius: rounded ? 'var(--jobinn-radius-full, 9999px)' : 'var(--jobinn-radius-sm, 4px)',
        opacity: 0.7,
        animation: 'jobinn-pulse var(--jobinn-motion-duration-slow, 350ms) ease-in-out infinite alternate',
        ...style,
      }}
      {...rest}
    />
  );
};
