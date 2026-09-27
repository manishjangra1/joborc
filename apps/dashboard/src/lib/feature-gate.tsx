'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ROUTES } from '@/config/routes';
import type { FeatureFlagId } from '@/config/feature-flags';
import { FEATURE_FLAGS } from '@/config/feature-flags';

export function useFeatureGate(flag: FeatureFlagId): boolean {
  const enabled = FEATURE_FLAGS[flag];
  const router = useRouter();

  useEffect(() => {
    if (!enabled) {
      router.replace(ROUTES.app);
    }
  }, [enabled, router]);

  return enabled;
}
