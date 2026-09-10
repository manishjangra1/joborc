import React from 'react';
import { Icon } from '../icons/Icon.js';
import type { JobinnIconName } from '../icons/registry.js';
import { Tooltip } from '../primitives/Tooltip.js';

export interface SideNavItem {
  id: string;
  label: string;
  href: string;
  icon: JobinnIconName;
  badgeCount?: number;
  children?: Omit<SideNavItem, 'children' | 'icon'>[];
}

export interface SideNavProps {
  items: SideNavItem[];
  collapsed: boolean;
  mobileOpen?: boolean;
  onMobileOpenChange?: (open: boolean) => void;
  currentPath: string;
  'aria-label'?: string;
  className?: string;
  style?: React.CSSProperties;
}

export const SideNav: React.FC<SideNavProps> = ({
  items,
  collapsed,
  currentPath,
  'aria-label': ariaLabel = 'Primary',
  className,
  style,
}) => {
  return (
    <nav
      aria-label={ariaLabel}
      className={className}
      style={{
        display: 'flex',
        flexDirection: 'column',
        width: collapsed ? '64px' : '240px',
        backgroundColor: 'var(--jobinn-color-bg-subtle)',
        borderRight: '1px solid var(--jobinn-color-border)',
        height: '100%',
        padding: 'var(--jobinn-space-3, 12px) var(--jobinn-space-2, 8px)',
        boxSizing: 'border-box',
        transition: 'width var(--jobinn-motion-duration-normal) var(--jobinn-motion-ease-hierarchy)',
        fontFamily: 'var(--jobinn-font-sans)',
        ...style,
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--jobinn-space-1, 4px)' }}>
        {items.map((item) => {
          const isActive = currentPath === item.href || currentPath.startsWith(item.href + '/');

          const linkContent = (
            <a
              key={item.id}
              href={item.href}
              aria-current={isActive ? 'page' : undefined}
              style={{
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--jobinn-space-3, 12px)',
                padding: 'var(--jobinn-space-2, 8px) var(--jobinn-space-3, 12px)',
                borderRadius: 'var(--jobinn-radius-md, 8px)',
                backgroundColor: isActive
                  ? 'var(--jobinn-color-bg-muted)'
                  : 'transparent',
                color: isActive
                  ? 'var(--jobinn-color-fg)'
                  : 'var(--jobinn-color-fg-muted)',
                textDecoration: 'none',
                fontSize: '0.875rem',
                fontWeight: isActive ? '600' : '500',
                transition: 'background-color var(--jobinn-motion-duration-fast)',
              }}
            >
              {isActive && (
                <span
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: '6px',
                    bottom: '6px',
                    width: '3px',
                    backgroundColor: 'var(--jobinn-color-accent)',
                    borderRadius: '0 2px 2px 0',
                  }}
                />
              )}
              <Icon
                name={item.icon}
                size="md"
                color={isActive ? 'accent' : 'inherit'}
                decorative={!collapsed}
                label={collapsed ? item.label : undefined}
              />
              {!collapsed && <span style={{ flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.label}</span>}
              {!collapsed && typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
                <span
                  style={{
                    fontSize: '0.75rem',
                    padding: '1px 6px',
                    borderRadius: 'var(--jobinn-radius-full, 9999px)',
                    backgroundColor: 'var(--jobinn-color-accent-muted)',
                    color: 'var(--jobinn-color-accent)',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {item.badgeCount}
                </span>
              )}
            </a>
          );

          if (collapsed) {
            return (
              <Tooltip key={item.id} content={item.label} position="right">
                {linkContent}
              </Tooltip>
            );
          }

          return linkContent;
        })}
      </div>
    </nav>
  );
};
