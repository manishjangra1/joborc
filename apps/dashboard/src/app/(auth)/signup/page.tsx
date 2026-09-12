import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AuthLayout } from '@/features/auth';

export const metadata: Metadata = {
  title: 'Create your account | Jobinn',
  description: 'Start managing asynchronous work with Jobinn.',
};

export default function SignupPage() {
  return (
    <Suspense fallback={<div className="min-h-screen w-full bg-bg" />}>
      <AuthLayout mode="signup" />
    </Suspense>
  );
}
