import React, { useState } from 'react';
import { SideNav, ThemeProvider, type SideNavItem, type BreadcrumbItem } from '@jobinn/ui';
import { TopNav } from './TopNav.js';

export interface AppShellProps {
  currentPath: string;
  breadcrumbs?: BreadcrumbItem[];
  children: React.ReactNode;
}

const DEFAULT_NAV_ITEMS: SideNavItem[] = [
  {
    id: 'overview',
    label: 'Overview',
    href: '/',
    icon: 'activity',
  },
  {
    id: 'queues',
    label: 'Queues',
    href: '/queues',
    icon: 'database',
  },
  {
    id: 'jobs',
    label: 'Jobs',
    href: '/jobs',
    icon: 'play',
  },
  {
    id: 'workers',
    label: 'Workers',
    href: '/workers',
    icon: 'server',
  },
  {
    id: 'api-keys',
    label: 'API Keys',
    href: '/settings/api-keys',
    icon: 'key',
  },
];

export const AppShell: React.FC<AppShellProps> = ({
  currentPath,
  breadcrumbs = [],
  children,
}) => {
  const [collapsed] = useState(false);

  return (
    <ThemeProvider defaultTheme="light">
      <div
        style={{
          display: 'flex',
          width: '100vw',
          height: '100vh',
          overflow: 'hidden',
          backgroundColor: 'var(--jobinn-color-bg)',
          color: 'var(--jobinn-color-fg)',
          fontFamily: 'var(--jobinn-font-sans)',
        }}
      >
        <SideNav
          items={DEFAULT_NAV_ITEMS}
          collapsed={collapsed}
          currentPath={currentPath}
        />
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            flex: 1,
            height: '100%',
            minWidth: 0,
            overflow: 'hidden',
          }}
        >
          <TopNav breadcrumbs={breadcrumbs} />
          <main
            id="main"
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: 'var(--jobinn-space-6, 24px)',
              boxSizing: 'border-box',
            }}
          >
            {children}
          </main>
        </div>
      </div>
    </ThemeProvider>
  );
};
