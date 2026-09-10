import React from 'react';

export interface TabItem {
  id: string;
  label: string;
  count?: number;
  disabled?: boolean;
}

export interface TabsProps {
  items: TabItem[];
  activeId: string;
  onChange: (id: string) => void;
  className?: string;
  style?: React.CSSProperties;
}

export const Tabs: React.FC<TabsProps> = ({
  items,
  activeId,
  onChange,
  className,
  style,
}) => {
  return (
    <div
      role="tablist"
      className={className}
      style={{
        display: 'flex',
        borderBottom: '1px solid var(--jobinn-color-border)',
        gap: 'var(--jobinn-space-4, 16px)',
        fontFamily: 'var(--jobinn-font-sans)',
        ...style,
      }}
    >
      {items.map((tab) => {
        const isActive = tab.id === activeId;

        return (
          <button
            key={tab.id}
            role="tab"
            type="button"
            aria-selected={isActive}
            disabled={tab.disabled}
            onClick={() => !tab.disabled && onChange(tab.id)}
            style={{
              background: 'none',
              border: 'none',
              borderBottom: isActive
                ? '2px solid var(--jobinn-color-accent)'
                : '2px solid transparent',
              padding: 'var(--jobinn-space-2, 8px) var(--jobinn-space-1, 4px) var(--jobinn-space-3, 12px)',
              fontSize: '0.875rem',
              fontWeight: isActive ? '600' : '500',
              color: isActive
                ? 'var(--jobinn-color-fg)'
                : 'var(--jobinn-color-fg-muted)',
              cursor: tab.disabled ? 'not-allowed' : 'pointer',
              opacity: tab.disabled ? 0.5 : 1,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 'var(--jobinn-space-2, 8px)',
              outline: 'none',
              transition: 'color var(--jobinn-motion-duration-fast), border-color var(--jobinn-motion-duration-fast)',
            }}
          >
            <span>{tab.label}</span>
            {typeof tab.count === 'number' && (
              <span
                style={{
                  fontSize: '0.75rem',
                  padding: '1px 6px',
                  borderRadius: 'var(--jobinn-radius-full, 9999px)',
                  backgroundColor: isActive
                    ? 'var(--jobinn-color-accent-muted)'
                    : 'var(--jobinn-color-bg-muted)',
                  color: isActive
                    ? 'var(--jobinn-color-accent)'
                    : 'var(--jobinn-color-fg-muted)',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};
