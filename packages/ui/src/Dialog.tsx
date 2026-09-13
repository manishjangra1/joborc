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
        zIndex: 'var(--joborc-z-modal-backdrop)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 'var(--joborc-space-4)',
        backgroundColor: 'var(--joborc-color-backdrop, rgba(0, 0, 0, 0.7))',
        backdropFilter: 'blur(4px)',
        WebkitBackdropFilter: 'blur(4px)',
        boxSizing: 'border-box',
      } as React.CSSProperties}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="joborc-dialog-title"
        className={className}
        style={
          {
            width: '100%',
            maxWidth: '32rem',
            maxHeight: 'calc(100vh - var(--joborc-space-8))',
            overflow: 'auto',
            backgroundColor: 'var(--joborc-color-surface)',
            border: '1px solid var(--joborc-color-border)',
            borderRadius: 'var(--joborc-radius-sm)',
            boxShadow: 'var(--joborc-shadow-modal)',
            fontFamily: 'var(--joborc-font-sans)',
            zIndex: 'var(--joborc-z-modal)',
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
            gap: 'var(--joborc-space-3)',
            padding: 'var(--joborc-space-4) var(--joborc-space-5)',
            borderBottom: '1px solid var(--joborc-color-border)',
          }}
        >
          <h2
            id="joborc-dialog-title"
            style={{
              margin: 0,
              fontSize: '1.125rem',
              fontWeight: 600,
              color: 'var(--joborc-color-fg)',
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
              width: 'var(--joborc-space-8)',
              height: 'var(--joborc-space-8)',
              margin: 'calc(var(--joborc-space-1) * -1) 0 0',
              padding: 0,
              border: '1px solid transparent',
              borderRadius: 'var(--joborc-radius-sm)',
              backgroundColor: 'transparent',
              color: 'var(--joborc-color-fg-secondary)',
              cursor: 'pointer',
              fontSize: '1.25rem',
              lineHeight: 1,
              fontFamily: 'var(--joborc-font-sans)',
            }}
          >
            ×
          </button>
        </div>

        {children != null ? (
          <div style={{ padding: 'var(--joborc-space-5)' }}>{children}</div>
        ) : null}

        {footer != null ? (
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'flex-end',
              gap: 'var(--joborc-space-2)',
              padding: 'var(--joborc-space-4) var(--joborc-space-5)',
              borderTop: '1px solid var(--joborc-color-border)',
            }}
          >
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
};
