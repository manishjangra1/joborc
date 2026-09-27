import { AppShell } from '@/components/layout/app-shell';
import { TenantProvider } from '@/components/providers/tenant-provider';
import { RealtimeProvider } from '@/features/realtime/realtime-provider';

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <TenantProvider>
      <RealtimeProvider>
        <AppShell>{children}</AppShell>
      </RealtimeProvider>
    </TenantProvider>
  );
}
