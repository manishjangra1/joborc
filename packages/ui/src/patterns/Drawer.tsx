import React, { useEffect } from 'react';
import { IconButton } from '../primitives/IconButton.js';

export interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children: React.ReactNode;
  position?: 'right' | 'left';
  width?: string;
  className?: string;
}

export const Drawer: React.FC<DrawerProps> = ({
  open,
  onClose,
  title,
  description,
  children,
  position = 'right',
  width = '420px',
  className,
}) => {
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
        zIndex: 'var(--jobinn-z-overlay, 1300)' as unknown as number,
        backgroundColor: 'rgba(3, 5, 10, 0.5)',
        display: 'flex',
        justifyContent: position === 'right' ? 'flex-end' : 'flex-start',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title || 'Drawer'}
        className={className}
        style={{
          width: '100%',
          maxWidth: width,
          height: '100%',
          backgroundColor: 'var(--jobinn-color-bg)',
          color: 'var(--jobinn-color-fg)',
          borderLeft: position === 'right' ? '1px solid var(--jobinn-color-border)' : 'none',
          borderRight: position === 'left' ? '1px solid var(--jobinn-color-border)' : 'none',
          boxShadow: 'var(--jobinn-shadow-2)',
          fontFamily: 'var(--jobinn-font-sans)',
          display: 'flex',
          flexDirection: 'column',
          animation: 'jobinn-slide-in var(--jobinn-motion-duration-normal) var(--jobinn-motion-ease-presence)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: 'var(--jobinn-space-4, 16px) var(--jobinn-space-5, 20px)',
            borderBottom: '1px solid var(--jobinn-color-border)',
          }}
        >
          <div>
            {title && (
              <h3
                style={{
                  margin: 0,
                  fontSize: '1.125rem',
                  fontWeight: '600',
                  color: 'var(--jobinn-color-fg)',
                }}
              >
                {title}
              </h3>
            )}
            {description && (
              <p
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
          <IconButton label="Close panel" icon="close" size="sm" onClick={onClose} />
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
      </div>
    </div>
  );
};
