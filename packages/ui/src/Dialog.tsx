'use client';

import React, { useEffect } from 'react';

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

export const Dialog: React.FC<DialogProps> = ({
  open,
  onClose,
  title,
  children,
  footer,
  className,
  style,
}) => {
  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };

    document.addEventListener('keydown', onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="presentation"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 'var(--jobinn-z-modal-backdrop)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 'var(--jobinn-space-4)',
        backgroundColor: 'var(--jobinn-color-backdrop, rgba(0, 0, 0, 0.7))',
        backdropFilter: 'blur(4px)',
        WebkitBackdropFilter: 'blur(4px)',
        boxSizing: 'border-box',
      } as React.CSSProperties}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="jobinn-dialog-title"
        className={className}
        style={
          {
            width: '100%',
            maxWidth: '32rem',
            maxHeight: 'calc(100vh - var(--jobinn-space-8))',
            overflow: 'auto',
            backgroundColor: 'var(--jobinn-color-surface)',
            border: '1px solid var(--jobinn-color-border)',
            borderRadius: 'var(--jobinn-radius-sm)',
            boxShadow: 'var(--jobinn-shadow-modal)',
            fontFamily: 'var(--jobinn-font-sans)',
            zIndex: 'var(--jobinn-z-modal)',
            boxSizing: 'border-box',
            ...style,
          } as React.CSSProperties
        }
        onClick={(event) => event.stopPropagation()}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: 'var(--jobinn-space-3)',
            padding: 'var(--jobinn-space-4) var(--jobinn-space-5)',
            borderBottom: '1px solid var(--jobinn-color-border)',
          }}
        >
          <h2
            id="jobinn-dialog-title"
            style={{
              margin: 0,
              fontSize: '1.125rem',
              fontWeight: 600,
              color: 'var(--jobinn-color-fg)',
            }}
          >
            {title}
          </h2>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 'var(--jobinn-space-8)',
              height: 'var(--jobinn-space-8)',
              margin: 'calc(var(--jobinn-space-1) * -1) 0 0',
              padding: 0,
              border: '1px solid transparent',
              borderRadius: 'var(--jobinn-radius-sm)',
              backgroundColor: 'transparent',
              color: 'var(--jobinn-color-fg-secondary)',
              cursor: 'pointer',
              fontSize: '1.25rem',
              lineHeight: 1,
              fontFamily: 'var(--jobinn-font-sans)',
            }}
          >
            ×
          </button>
        </div>

        {children != null ? (
          <div style={{ padding: 'var(--jobinn-space-5)' }}>{children}</div>
        ) : null}

        {footer != null ? (
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'flex-end',
              gap: 'var(--jobinn-space-2)',
              padding: 'var(--jobinn-space-4) var(--jobinn-space-5)',
              borderTop: '1px solid var(--jobinn-color-border)',
            }}
          >
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
};
