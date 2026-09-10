import React, { useEffect, useRef } from 'react';
import { IconButton } from '../primitives/IconButton.js';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: string;
  className?: string;
}

export const Modal: React.FC<ModalProps> = ({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  maxWidth = '540px',
  className,
}) => {
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 'var(--jobinn-z-modal-backdrop, 1400)' as unknown as number,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(3, 5, 10, 0.65)',
        backdropFilter: 'blur(2px)',
        padding: 'var(--jobinn-space-4, 16px)',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        aria-describedby={description ? 'modal-desc' : undefined}
        className={className}
        style={{
          width: '100%',
          maxWidth,
          backgroundColor: 'var(--jobinn-color-bg)',
          color: 'var(--jobinn-color-fg)',
          border: '1px solid var(--jobinn-color-border)',
          borderRadius: 'var(--jobinn-radius-lg, 12px)',
          boxShadow: 'var(--jobinn-shadow-2)',
          fontFamily: 'var(--jobinn-font-sans)',
          display: 'flex',
          flexDirection: 'column',
          maxHeight: '90vh',
          outline: 'none',
          animation: 'jobinn-fade-in var(--jobinn-motion-duration-fast) var(--jobinn-motion-ease-presence)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            padding: 'var(--jobinn-space-4, 16px) var(--jobinn-space-5, 20px)',
            borderBottom: '1px solid var(--jobinn-color-border)',
          }}
        >
          <div>
            <h3
              id="modal-title"
              style={{
                margin: 0,
                fontSize: '1.125rem',
                fontWeight: '600',
                color: 'var(--jobinn-color-fg)',
              }}
            >
              {title}
            </h3>
            {description && (
              <p
                id="modal-desc"
                style={{
                  margin: '4px 0 0 0',
                  fontSize: '0.875rem',
                  color: 'var(--jobinn-color-fg-muted)',
                }}
              >
                {description}
              </p>
            )}
          </div>
          <IconButton label="Close dialog" icon="close" size="sm" onClick={onClose} />
        </div>

        <div
          style={{
            padding: 'var(--jobinn-space-5, 20px)',
            overflowY: 'auto',
            flex: 1,
            fontSize: '0.875rem',
          }}
        >
          {children}
        </div>

        {footer && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              gap: 'var(--jobinn-space-3, 12px)',
              padding: 'var(--jobinn-space-4, 16px) var(--jobinn-space-5, 20px)',
              borderTop: '1px solid var(--jobinn-color-border)',
              backgroundColor: 'var(--jobinn-color-bg-subtle)',
              borderBottomLeftRadius: 'var(--jobinn-radius-lg, 12px)',
              borderBottomRightRadius: 'var(--jobinn-radius-lg, 12px)',
            }}
          >
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
