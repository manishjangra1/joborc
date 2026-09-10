import { AppShell } from '@/components/layout/app-shell';
import { TenantProvider } from '@/components/providers/tenant-provider';

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <TenantProvider>
      <AppShell>{children}</AppShell>
    </TenantProvider>
  );
}
