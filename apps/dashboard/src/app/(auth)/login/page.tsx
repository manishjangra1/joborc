'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { LogoMark } from '@/components/ui/logo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function LoginPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    // MOCK AUTH — replace with real session cookie flow
    setTimeout(() => router.push('/app'), 400);
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <Link href="/" className="mb-2 flex items-center gap-2 text-base font-semibold text-fg">
          <LogoMark size={28} />
          <span>Jobinn</span>
        </Link>
        <CardTitle>Sign in</CardTitle>
        <CardDescription>Access your Jobinn dashboard.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="email" className="text-sm font-medium text-fg">
              Email
            </label>
            <Input id="email" type="email" placeholder="you@company.com" required />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="password" className="text-sm font-medium text-fg">
              Password
            </label>
            <Input id="password" type="password" required />
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>
        <p className="mt-4 text-center text-sm text-fg-secondary">
          No account?{' '}
          <Link href="/signup" className="font-medium text-fg hover:underline">
            Create one
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
