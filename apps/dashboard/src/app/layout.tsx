import React from 'react';
import { AppShell } from '../shared/shell/AppShell.js';

export interface RootLayoutProps {
  children: React.ReactNode;
}

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="en">
      <head>
        <title>Jobinn Dashboard</title>
        <meta name="description" content="Operational dashboard for Jobinn background jobs" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body style={{ margin: 0, padding: 0 }}>
        <AppShell currentPath="/">
          {children}
        </AppShell>
      </body>
    </html>
  );
}
