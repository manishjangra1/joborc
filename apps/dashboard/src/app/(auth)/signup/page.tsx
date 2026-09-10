'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { LogoMark } from '@/components/ui/logo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function SignupPage() {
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
        <CardTitle>Create account</CardTitle>
        <CardDescription>Start observing jobs in minutes.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="name" className="text-sm font-medium text-fg">
              Name
            </label>
            <Input id="name" placeholder="Manish" required />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="email" className="text-sm font-medium text-fg">
              Work email
            </label>
            <Input id="email" type="email" placeholder="you@company.com" required />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="password" className="text-sm font-medium text-fg">
              Password
            </label>
            <Input id="password" type="password" required minLength={8} />
          </div>
          <Button type="submit" variant="accent" className="w-full" disabled={loading}>
            {loading ? 'Creating…' : 'Create account'}
          </Button>
        </form>
        <p className="mt-4 text-center text-sm text-fg-secondary">
          Already have an account?{' '}
          <Link href="/login" className="font-medium text-fg hover:underline">
            Sign in
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
