'use client';

import * as React from 'react';
import { FEATURE_FLAGS, type FeatureFlags } from '@/config/feature-flags';

const FeatureFlagsContext = React.createContext<FeatureFlags | null>(null);

export function FeatureFlagsProvider({
  flags,
  children,
}: {
  flags: FeatureFlags;
  children: React.ReactNode;
}) {
  return (
    <FeatureFlagsContext.Provider value={flags}>{children}</FeatureFlagsContext.Provider>
  );
}

/** Runtime flags from the server layout when wrapped; otherwise build-time fallback. */
export function useFeatureFlags(): FeatureFlags {
  return React.useContext(FeatureFlagsContext) ?? FEATURE_FLAGS;
}
