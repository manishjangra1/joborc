import React from 'react';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> { }

/** Simple surface container — Ash & Lime card shadow + border. */
export const Card: React.FC<CardProps> = ({ className, style, children, ...rest }) => {
  const baseStyle: React.CSSProperties = {
    backgroundColor: 'var(--joborc-color-surface)',
    border: '1px solid var(--joborc-color-border)',
    borderRadius: 'var(--joborc-radius-sm)',
    boxShadow: 'var(--joborc-shadow-card)',
    fontFamily: 'var(--joborc-font-sans)',
    boxSizing: 'border-box',
    ...style,
  };

  return (
    <div className={className} style={baseStyle} {...rest}>
      {children}
    </div>
  );
};
