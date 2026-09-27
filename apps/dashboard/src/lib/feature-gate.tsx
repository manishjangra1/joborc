'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useFeatureFlags } from '@/components/providers/feature-flags-provider';
import { ROUTES } from '@/config/routes';
import type { FeatureFlagId } from '@/config/feature-flags';

export function useFeatureGate(flag: FeatureFlagId): boolean {
  const flags = useFeatureFlags();
  const enabled = flags[flag];
  const router = useRouter();

  useEffect(() => {
    if (!enabled) {
      router.replace(ROUTES.app);
    }
  }, [enabled, router]);

  return enabled;
}
