import React from 'react';

export interface DataListItem {
  id: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  meta?: React.ReactNode;
  actions?: React.ReactNode;
  href?: string;
}

export interface DataListProps {
  items: DataListItem[];
  density?: 'comfortable' | 'compact';
  empty?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

export const DataList: React.FC<DataListProps> = ({
  items,
  density = 'comfortable',
  empty,
  className,
  style,
}) => {
  const isCompact = density === 'compact';
  const paddingY = isCompact ? 'var(--jobinn-space-2, 8px)' : 'var(--jobinn-space-3, 12px)';

  if (items.length === 0) {
    return (
      <div
        className={className}
        style={{
          padding: 'var(--jobinn-space-8, 32px)',
          textAlign: 'center',
          color: 'var(--jobinn-color-fg-muted)',
          fontFamily: 'var(--jobinn-font-sans)',
          border: '1px solid var(--jobinn-color-border)',
          borderRadius: 'var(--jobinn-radius-md, 8px)',
          backgroundColor: 'var(--jobinn-color-bg)',
          ...style,
        }}
      >
        {empty || 'No items to display.'}
      </div>
    );
  }

  return (
    <ul
      role="list"
      className={className}
      style={{
        listStyle: 'none',
        padding: 0,
        margin: 0,
        border: '1px solid var(--jobinn-color-border)',
        borderRadius: 'var(--jobinn-radius-md, 8px)',
        backgroundColor: 'var(--jobinn-color-bg)',
        fontFamily: 'var(--jobinn-font-sans)',
        ...style,
      }}
    >
      {items.map((item, index) => (
        <li
          key={item.id}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: `${paddingY} var(--jobinn-space-4, 16px)`,
            borderBottom:
              index < items.length - 1 ? '1px solid var(--jobinn-color-border)' : 'none',
            gap: 'var(--jobinn-space-3, 12px)',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0, flex: 1 }}>
            <div style={{ fontWeight: '500', color: 'var(--jobinn-color-fg)', fontSize: '0.875rem' }}>
              {item.title}
            </div>
            {item.subtitle && (
              <div style={{ color: 'var(--jobinn-color-fg-muted)', fontSize: '0.75rem' }}>
                {item.subtitle}
              </div>
            )}
          </div>
          {item.meta && <div style={{ flexShrink: 0 }}>{item.meta}</div>}
          {item.actions && <div style={{ flexShrink: 0 }}>{item.actions}</div>}
        </li>
      ))}
    </ul>
  );
};
