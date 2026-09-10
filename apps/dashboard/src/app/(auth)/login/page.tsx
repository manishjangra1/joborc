import { Suspense } from 'react';
import { AuthLayout } from '@/features/auth';

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="h-screen w-full bg-bg" />}>
      <AuthLayout mode="login" />
    </Suspense>
  );
}
