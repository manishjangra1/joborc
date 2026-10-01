'use client';

import { ApiKeysPanel } from '@/features/api-keys/api-keys-panel';
import { useTenant } from '@/components/providers/tenant-provider';
import { NoOrganizationState } from '@/components/ui/no-organization-state';
import { SelectProjectState } from '@/components/ui/select-project-state';
import { Skeleton } from '@/components/ui/skeleton';

export default function ApiKeysPage() {
  const { activeOrg, activeProject, isLoading: tenantLoading } = useTenant();

  if (tenantLoading) {
    return (
      <div className="h-[calc(100vh-var(--joborc-topbar-height)-3rem)] flex flex-col space-y-4 overflow-hidden">
        <div className="flex items-center justify-between pb-3 border-b border-border/80">
          <div className="space-y-1">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-6 w-32" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-8 w-20" />
            <Skeleton className="h-8 w-28" />
          </div>
        </div>
        <Skeleton className="h-16 w-full shrink-0 rounded-lg" />
        <Skeleton className="h-10 w-full shrink-0 rounded-md" />
        <Skeleton className="flex-1 w-full rounded-lg" />
      </div>
    );
  }

  if (!activeOrg) {
    return <NoOrganizationState />;
  }

  if (!activeProject) {
    return <SelectProjectState />;
  }

  return <ApiKeysPanel />;
}
