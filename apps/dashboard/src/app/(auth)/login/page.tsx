import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AuthLayout } from '@/features/auth';
import { AuthShell } from '@/features/auth/components/auth-shell';

export const metadata: Metadata = {
  title: 'Sign in',
  description: 'Sign in to manage your background jobs and workers.',
  robots: { index: false, follow: false },
};

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <AuthShell>
          <div className="mx-auto h-64 w-full max-w-[37.5rem] border border-border bg-surface" />
        </AuthShell>
      }
    >
      <AuthLayout mode="login" />
    </Suspense>
  );
}
