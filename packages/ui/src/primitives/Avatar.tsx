import React from 'react';

export interface AvatarProps extends React.HTMLAttributes<HTMLDivElement> {
  name?: string;
  src?: string;
  size?: 'sm' | 'md' | 'lg';
}

const sizeMap = {
  sm: 24,
  md: 32,
  lg: 40,
};

function getInitials(name?: string): string {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export const Avatar: React.FC<AvatarProps> = ({
  name,
  src,
  size = 'md',
  className,
  style,
  ...rest
}) => {
  const dimension = sizeMap[size];

  return (
    <div
      role="img"
      aria-label={name || 'Avatar'}
      className={className}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: dimension,
        height: dimension,
        borderRadius: 'var(--jobinn-radius-full, 9999px)',
        backgroundColor: 'var(--jobinn-color-bg-muted)',
        color: 'var(--jobinn-color-fg)',
        fontFamily: 'var(--jobinn-font-sans)',
        fontSize: size === 'sm' ? '0.75rem' : size === 'md' ? '0.875rem' : '1rem',
        fontWeight: '600',
        border: '1px solid var(--jobinn-color-border)',
        overflow: 'hidden',
        userSelect: 'none',
        ...style,
      }}
      {...rest}
    >
      {src ? (
        <img
          src={src}
          alt={name || 'Avatar'}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
      ) : (
        getInitials(name)
      )}
    </div>
  );
};
