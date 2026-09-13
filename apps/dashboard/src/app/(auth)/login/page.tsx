import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AuthLayout } from '@/features/auth';

export const metadata: Metadata = {
  title: 'Sign in | JobOrc',
  description: 'Sign in to manage your background jobs and workers.',
};

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen w-full bg-bg" />}>
      <AuthLayout mode="login" />
    </Suspense>
  );
}
