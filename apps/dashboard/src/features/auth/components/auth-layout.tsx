'use client';

import { AuthShell } from './auth-shell';
import { AuthPanel } from './auth-panel';

export interface AuthLayoutProps {
  mode: 'login' | 'signup';
}

/**
 * Login / signup entry — shared shell + split auth surface.
 */
export function AuthLayout({ mode }: AuthLayoutProps) {
  return (
    <AuthShell>
      <AuthPanel mode={mode} />
    </AuthShell>
  );
}
