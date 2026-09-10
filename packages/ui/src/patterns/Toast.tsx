import React from 'react';
import { Icon } from '../icons/Icon.js';
import type { JobinnIconName } from '../icons/registry.js';
import { IconButton } from '../primitives/IconButton.js';

export type ToastTone = 'info' | 'success' | 'warning' | 'danger';

export interface ToastProps {
  id: string;
  tone?: ToastTone;
  title: string;
  message?: string;
  onDismiss?: (id: string) => void;
  className?: string;
  style?: React.CSSProperties;
}

const toneIconMap: Record<ToastTone, JobinnIconName> = {
  info: 'activity',
  success: 'check',
  warning: 'alert',
  danger: 'alert',
};

export const Toast: React.FC<ToastProps> = ({
  id,
  tone = 'info',
  title,
  message,
  onDismiss,
  className,
  style,
}) => {
  const icon = toneIconMap[tone];

  return (
    <div
      role="status"
      className={className}
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: 'var(--jobinn-space-3, 12px)',
        padding: 'var(--jobinn-space-3, 12px) var(--jobinn-space-4, 16px)',
        backgroundColor: 'var(--jobinn-color-bg)',
        color: 'var(--jobinn-color-fg)',
        border: '1px solid var(--jobinn-color-border-strong)',
        borderRadius: 'var(--jobinn-radius-md, 8px)',
        boxShadow: 'var(--jobinn-shadow-2)',
        fontFamily: 'var(--jobinn-font-sans)',
        minWidth: '280px',
        maxWidth: '420px',
        animation: 'jobinn-fade-in var(--jobinn-motion-duration-fast) var(--jobinn-motion-ease-presence)',
        ...style,
      }}
    >
      <div style={{ flexShrink: 0, marginTop: '2px' }}>
        <Icon name={icon} size="sm" color={tone} decorative={true} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: '0.875rem', fontWeight: '600' }}>{title}</div>
        {message && (
          <div style={{ fontSize: '0.8125rem', color: 'var(--jobinn-color-fg-muted)', marginTop: '2px' }}>
            {message}
          </div>
        )}
      </div>
      {onDismiss && (
        <IconButton
          label="Dismiss notification"
          icon="close"
          size="sm"
          onClick={() => onDismiss(id)}
        />
      )}
    </div>
  );
};
