import React from 'react';
import { JobinnIconName, iconSvgPaths } from './registry.js';

export type IconSizeToken = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export interface IconProps extends React.SVGAttributes<SVGSVGElement> {
  name: JobinnIconName;
  size?: IconSizeToken;
  stroke?: 'regular' | 'emphasis';
  color?: 'inherit' | 'fg' | 'fg-muted' | 'accent' | 'danger' | 'warning' | 'success' | 'info';
  decorative?: boolean;
  label?: string;
  className?: string;
}

const sizeMap: Record<IconSizeToken, number> = {
  xs: 12,
  sm: 16,
  md: 20,
  lg: 24,
  xl: 32,
};

const strokeMap: Record<'regular' | 'emphasis', number> = {
  regular: 1.75,
  emphasis: 2.25,
};

const colorMap: Record<NonNullable<IconProps['color']>, string> = {
  inherit: 'currentColor',
  fg: 'var(--jobinn-color-fg)',
  'fg-muted': 'var(--jobinn-color-fg-muted)',
  accent: 'var(--jobinn-color-accent)',
  danger: 'var(--jobinn-color-danger)',
  warning: 'var(--jobinn-color-warning)',
  success: 'var(--jobinn-color-success)',
  info: 'var(--jobinn-color-info)',
};

export const Icon: React.FC<IconProps> = ({
  name,
  size = 'md',
  stroke = 'regular',
  color = 'inherit',
  decorative = true,
  label,
  className,
  style,
  ...rest
}) => {
  const dimension = sizeMap[size];
  const strokeWidth = strokeMap[stroke];
  const resolvedColor = colorMap[color];
  const content = iconSvgPaths[name];

  if (!content) {
    return null;
  }

  const ariaAttributes = decorative
    ? { 'aria-hidden': true }
    : { 'aria-label': label, role: 'img' };

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={dimension}
      height={dimension}
      viewBox="0 0 24 24"
      fill="none"
      stroke={resolvedColor}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={{ display: 'inline-block', verticalAlign: 'middle', flexShrink: 0, ...style }}
      {...ariaAttributes}
      {...rest}
    >
      {content}
    </svg>
  );
};
