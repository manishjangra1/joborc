import React from 'react';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {}

/** Simple surface container — Ash & Lime card shadow + border. */
export const Card: React.FC<CardProps> = ({ className, style, children, ...rest }) => {
  const baseStyle: React.CSSProperties = {
    backgroundColor: 'var(--jobinn-color-surface)',
    border: '1px solid var(--jobinn-color-border)',
    borderRadius: 'var(--jobinn-radius-sm)',
    boxShadow: 'var(--jobinn-shadow-card)',
    fontFamily: 'var(--jobinn-font-sans)',
    boxSizing: 'border-box',
    ...style,
  };

  return (
    <div className={className} style={baseStyle} {...rest}>
      {children}
    </div>
  );
};
