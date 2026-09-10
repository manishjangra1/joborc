import React, { useState, useEffect, useRef } from 'react';
import { Icon } from '../icons/Icon.js';
import type { JobinnIconName } from '../icons/registry.js';

export interface CommandItem {
  id: string;
  label: string;
  group?: string;
  icon?: JobinnIconName;
  shortcut?: string;
  onSelect: () => void;
}

export interface CommandPaletteLiteProps {
  open: boolean;
  onClose: () => void;
  items: CommandItem[];
  placeholder?: string;
}

export const CommandPaletteLite: React.FC<CommandPaletteLiteProps> = ({
  open,
  onClose,
  items,
  placeholder = 'Type a command or search...',
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const filteredItems = items.filter((item) =>
    item.label.toLowerCase().includes(query.toLowerCase())
  );

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % (filteredItems.length || 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + (filteredItems.length || 1)) % (filteredItems.length || 1));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (filteredItems[selectedIndex]) {
          filteredItems[selectedIndex].onSelect();
          onClose();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose, filteredItems, selectedIndex]);

  if (!open) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 'var(--jobinn-z-popover, 1600)' as unknown as number,
        backgroundColor: 'rgba(3, 5, 10, 0.65)',
        backdropFilter: 'blur(2px)',
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        paddingTop: '12vh',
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
        aria-label="Command palette"
        style={{
          width: '100%',
          maxWidth: '560px',
          backgroundColor: 'var(--jobinn-color-bg)',
          color: 'var(--jobinn-color-fg)',
          border: '1px solid var(--jobinn-color-border-strong)',
          borderRadius: 'var(--jobinn-radius-lg, 12px)',
          boxShadow: 'var(--jobinn-shadow-2)',
          fontFamily: 'var(--jobinn-font-sans)',
          overflow: 'hidden',
          animation: 'jobinn-fade-in var(--jobinn-motion-duration-fast)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            padding: 'var(--jobinn-space-3, 12px) var(--jobinn-space-4, 16px)',
            borderBottom: '1px solid var(--jobinn-color-border)',
            gap: 'var(--jobinn-space-2, 8px)',
          }}
        >
          <Icon name="search" size="sm" color="fg-muted" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder={placeholder}
            style={{
              width: '100%',
              border: 'none',
              outline: 'none',
              backgroundColor: 'transparent',
              fontFamily: 'inherit',
              fontSize: '1rem',
              color: 'var(--jobinn-color-fg)',
            }}
          />
        </div>

        <div style={{ maxHeight: '320px', overflowY: 'auto', padding: 'var(--jobinn-space-2, 8px)' }}>
          {filteredItems.length === 0 ? (
            <div
              style={{
                padding: 'var(--jobinn-space-6, 24px)',
                textAlign: 'center',
                color: 'var(--jobinn-color-fg-muted)',
                fontSize: '0.875rem',
              }}
            >
              No matching commands.
            </div>
          ) : (
            filteredItems.map((item, idx) => {
              const isSelected = idx === selectedIndex;

              return (
                <div
                  key={item.id}
                  onClick={() => {
                    item.onSelect();
                    onClose();
                  }}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: 'var(--jobinn-space-2, 8px) var(--jobinn-space-3, 12px)',
                    borderRadius: 'var(--jobinn-radius-md, 8px)',
                    backgroundColor: isSelected
                      ? 'var(--jobinn-color-accent-muted)'
                      : 'transparent',
                    color: isSelected
                      ? 'var(--jobinn-color-accent)'
                      : 'var(--jobinn-color-fg)',
                    cursor: 'pointer',
                    fontSize: '0.875rem',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--jobinn-space-2, 8px)' }}>
                    {item.icon && <Icon name={item.icon} size="sm" decorative={true} />}
                    <span>{item.label}</span>
                  </div>
                  {item.shortcut && (
                    <kbd
                      style={{
                        fontSize: '0.75rem',
                        padding: '2px 6px',
                        backgroundColor: 'var(--jobinn-color-bg-muted)',
                        color: 'var(--jobinn-color-fg-muted)',
                        borderRadius: 'var(--jobinn-radius-sm, 4px)',
                        fontFamily: 'var(--jobinn-font-mono)',
                      }}
                    >
                      {item.shortcut}
                    </kbd>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
