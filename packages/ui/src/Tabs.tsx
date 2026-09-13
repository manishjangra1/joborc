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
        gap: 'var(--joborc-space-1)',
        padding: 'var(--joborc-space-1)',
        backgroundColor: 'var(--joborc-color-surface-elevated)',
        border: '1px solid var(--joborc-color-border)',
        borderRadius: 'var(--joborc-radius-sm)',
        fontFamily: 'var(--joborc-font-sans)',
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
              padding: 'var(--joborc-space-1) var(--joborc-space-3)',
              fontSize: '0.875rem',
              fontFamily: 'var(--joborc-font-sans)',
              lineHeight: 1.25,
              border: '1px solid transparent',
              borderBottom: active ? '2px solid var(--joborc-color-brand)' : '2px solid transparent',
              borderRadius: 'var(--joborc-radius-sm)',
              cursor: disabled ? 'not-allowed' : 'pointer',
              opacity: disabled ? 0.5 : 1,
              backgroundColor: active ? 'var(--joborc-color-surface)' : 'transparent',
              color: active ? 'var(--joborc-color-fg)' : 'var(--joborc-color-fg-secondary)',
              fontWeight: active ? 600 : 500,
              boxShadow: active ? 'var(--joborc-shadow-card)' : 'none',
              transition: `background-color var(--joborc-motion-duration-fast) var(--joborc-motion-ease-feedback), color var(--joborc-motion-duration-fast) var(--joborc-motion-ease-feedback)`,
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
