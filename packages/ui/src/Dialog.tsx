'use client';

import React, { useEffect, useId, useState } from 'react';
import { createPortal } from 'react-dom';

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
  const titleId = useId();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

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

  if (!open || !mounted) return null;

  return createPortal(
    <div
      role="presentation"
      style={
        {
          position: 'fixed',
          inset: 0,
          zIndex: 'var(--joborc-z-modal-backdrop, 1400)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 'var(--joborc-space-4, 1rem)',
          backgroundColor: 'var(--joborc-color-backdrop, rgba(10, 10, 10, 0.55))',
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)',
          boxSizing: 'border-box',
        } as React.CSSProperties
      }
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={className}
        style={
          {
            width: '100%',
            maxWidth: '32rem',
            maxHeight: 'calc(100vh - var(--joborc-space-8, 2rem))',
            overflow: 'auto',
            backgroundColor: 'var(--joborc-color-surface, #ffffff)',
            border: '1px solid var(--joborc-color-border, #e5e7eb)',
            borderRadius: 'var(--joborc-radius-sm, 6px)',
            boxShadow: 'var(--joborc-shadow-modal, 0 20px 60px rgba(0, 0, 0, 0.12))',
            fontFamily: 'var(--joborc-font-sans, inherit)',
            zIndex: 'var(--joborc-z-modal, 1500)',
            boxSizing: 'border-box',
            ...style,
          } as React.CSSProperties
        }
        onClick={(event) => event.stopPropagation()}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 'var(--joborc-space-3, 0.75rem)',
            padding: 'var(--joborc-space-3, 0.75rem) var(--joborc-space-5, 1.25rem)',
            borderBottom: '1px solid var(--joborc-color-border, #e5e7eb)',
            backgroundColor: 'color-mix(in srgb, var(--joborc-color-surface-elevated, #f6f7f4) 30%, transparent)',
          }}
        >
          <h2
            id={titleId}
            style={{
              margin: 0,
              fontSize: '0.875rem',
              fontWeight: 600,
              letterSpacing: '-0.01em',
              color: 'var(--joborc-color-fg, #111111)',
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
              width: 'var(--joborc-space-8, 2rem)',
              height: 'var(--joborc-space-8, 2rem)',
              margin: 0,
              padding: 0,
              border: '1px solid transparent',
              borderRadius: 'var(--joborc-radius-sm, 6px)',
              backgroundColor: 'transparent',
              color: 'var(--joborc-color-fg-secondary, #5f6368)',
              cursor: 'pointer',
              fontSize: '1.25rem',
              lineHeight: 1,
              fontFamily: 'var(--joborc-font-sans, inherit)',
            }}
          >
            ×
          </button>
        </div>

        {children != null ? (
          <div style={{ padding: 'var(--joborc-space-5, 1.25rem)' }}>{children}</div>
        ) : null}

        {footer != null ? (
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'flex-end',
              gap: 'var(--joborc-space-2, 0.5rem)',
              padding: 'var(--joborc-space-3, 0.75rem) var(--joborc-space-5, 1.25rem)',
              borderTop: '1px solid var(--joborc-color-border, #e5e7eb)',
              backgroundColor: 'color-mix(in srgb, var(--joborc-color-surface-elevated, #f6f7f4) 30%, transparent)',
            }}
          >
            {footer}
          </div>
        ) : null}
      </div>
    </div>,
    document.body,
  );
};
