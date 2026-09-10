import React from 'react';
import { Icon } from '../icons/Icon.js';
import type { JobinnIconName } from '../icons/registry.js';
import { IconButton } from '../primitives/IconButton.js';

export type BannerTone = 'info' | 'warning' | 'danger' | 'success';

export interface BannerProps {
  tone?: BannerTone;
  title?: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
  onDismiss?: () => void;
  className?: string;
  style?: React.CSSProperties;
}

const toneMap: Record<
  BannerTone,
  { icon: JobinnIconName; bg: string; border: string; fg: string; iconColor: string }
> = {
  info: {
    icon: 'activity',
    bg: 'var(--jobinn-color-bg-subtle)',
    border: 'var(--jobinn-color-border-strong)',
    fg: 'var(--jobinn-color-fg)',
    iconColor: 'var(--jobinn-color-info)',
  },
  warning: {
    icon: 'alert',
    bg: 'var(--jobinn-color-job-retrying)',
    border: 'var(--jobinn-color-warning)',
    fg: 'var(--jobinn-color-job-retrying-fg)',
    iconColor: 'var(--jobinn-color-warning)',
  },
  danger: {
    icon: 'alert',
    bg: 'var(--jobinn-color-job-failed)',
    border: 'var(--jobinn-color-danger)',
    fg: 'var(--jobinn-color-job-failed-fg)',
    iconColor: 'var(--jobinn-color-danger)',
  },
  success: {
    icon: 'check',
    bg: 'var(--jobinn-color-job-succeeded)',
    border: 'var(--jobinn-color-success)',
    fg: 'var(--jobinn-color-job-succeeded-fg)',
    iconColor: 'var(--jobinn-color-success)',
  },
};

export const Banner: React.FC<BannerProps> = ({
  tone = 'info',
  title,
  children,
  action,
  onDismiss,
  className,
  style,
}) => {
  const currentTone = toneMap[tone];

  return (
    <div
      role="region"
      aria-label={title || 'Notice'}
      className={className}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 'var(--jobinn-space-3, 12px)',
        padding: 'var(--jobinn-space-3, 12px) var(--jobinn-space-4, 16px)',
        backgroundColor: currentTone.bg,
        border: `1px solid ${currentTone.border}`,
        borderRadius: 'var(--jobinn-radius-md, 8px)',
        color: currentTone.fg,
        fontFamily: 'var(--jobinn-font-sans)',
        fontSize: '0.875rem',
        ...style,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--jobinn-space-3, 12px)', flex: 1, minWidth: 0 }}>
        <Icon name={currentTone.icon} size="md" color={tone} decorative={true} />
        <div style={{ flex: 1, minWidth: 0 }}>
          {title && <span style={{ fontWeight: '600', marginRight: '8px' }}>{title}:</span>}
          {children && <span>{children}</span>}
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--jobinn-space-2, 8px)', flexShrink: 0 }}>
        {action}
        {onDismiss && (
          <IconButton label="Dismiss notice" icon="close" size="sm" onClick={onDismiss} />
        )}
      </div>
    </div>
  );
};
