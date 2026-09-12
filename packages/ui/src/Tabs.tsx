import React from 'react';

export interface TabItem {
  value: string;
  label: React.ReactNode;
  disabled?: boolean;
}

export interface TabsProps {
  value: string;
  onValueChange: (value: string) => void;
  items: TabItem[];
  className?: string;
  style?: React.CSSProperties;
}

export const Tabs: React.FC<TabsProps> = ({
  value,
  onValueChange,
  items,
  className,
  style,
}) => {
  return (
    <div
      role="tablist"
      className={className}
      style={{
        display: 'inline-flex',
        gap: 'var(--jobinn-space-1)',
        padding: 'var(--jobinn-space-1)',
        backgroundColor: 'var(--jobinn-color-surface-elevated)',
        border: '1px solid var(--jobinn-color-border)',
        borderRadius: 'var(--jobinn-radius-sm)',
        fontFamily: 'var(--jobinn-font-sans)',
        boxSizing: 'border-box',
        ...style,
      }}
    >
      {items.map((item) => {
        const active = item.value === value;
        const disabled = Boolean(item.disabled);

        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            disabled={disabled}
            onClick={() => {
              if (!disabled) onValueChange(item.value);
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 'var(--jobinn-space-1) var(--jobinn-space-3)',
              fontSize: '0.875rem',
              fontFamily: 'var(--jobinn-font-sans)',
              lineHeight: 1.25,
              border: '1px solid transparent',
              borderBottom: active ? '2px solid var(--jobinn-color-brand)' : '2px solid transparent',
              borderRadius: 'var(--jobinn-radius-sm)',
              cursor: disabled ? 'not-allowed' : 'pointer',
              opacity: disabled ? 0.5 : 1,
              backgroundColor: active ? 'var(--jobinn-color-surface)' : 'transparent',
              color: active ? 'var(--jobinn-color-fg)' : 'var(--jobinn-color-fg-secondary)',
              fontWeight: active ? 600 : 500,
              boxShadow: active ? 'var(--jobinn-shadow-card)' : 'none',
              transition: `background-color var(--jobinn-motion-duration-fast) var(--jobinn-motion-ease-feedback), color var(--jobinn-motion-duration-fast) var(--jobinn-motion-ease-feedback)`,
              outline: 'none',
              boxSizing: 'border-box',
              whiteSpace: 'nowrap',
            }}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
};
