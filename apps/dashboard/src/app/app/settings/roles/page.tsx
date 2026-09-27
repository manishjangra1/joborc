'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ROUTES } from '@/config/routes';
import { Skeleton } from '@/components/ui/skeleton';

/** Legacy path — roles live in Settings → Security & Access. */
export default function SettingsRolesRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace(ROUTES.roles);
  }, [router]);

  return <Skeleton className="h-48 w-full" />;
}
