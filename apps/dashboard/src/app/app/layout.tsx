import { AppShell } from '@/components/layout/app-shell';
import { FeatureFlagsProvider } from '@/components/providers/feature-flags-provider';
import { TenantProvider } from '@/components/providers/tenant-provider';
import { readFeatureFlags } from '@/config/feature-flags';
import { RealtimeProvider } from '@/features/realtime/realtime-provider';

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Snapshot runtime env on the server and pass to the client so nav/gates
  // hydrate with the same flags (NEXT_PUBLIC_* alone can diverge at build vs run).
  const featureFlags = readFeatureFlags();

  return (
    <FeatureFlagsProvider flags={featureFlags}>
      <TenantProvider>
        <RealtimeProvider>
          <AppShell>{children}</AppShell>
        </RealtimeProvider>
      </TenantProvider>
    </FeatureFlagsProvider>
  );
}
