'use client';

import { PageHeader } from '@/components/ui/page-header';
import { NoOrganizationState } from '@/components/ui/no-organization-state';
import { Skeleton } from '@/components/ui/skeleton';
import { useTenant } from '@/components/providers/tenant-provider';
import { RolesCatalogPanel } from '@/features/team/roles-catalog-panel';
import { useFeatureGate } from '@/lib/feature-gate';

export default function SettingsRolesPage() {
  const enabledFlag = useFeatureGate('enterpriseRbac');
  const { activeOrg, isLoading } = useTenant();
  const orgId = activeOrg?.id;

  if (!enabledFlag) return null;
  if (isLoading) return <Skeleton className="h-48 w-full" />;
  if (!orgId) return <NoOrganizationState />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Roles & permissions"
        description="Read-only catalog mirrored from server RBAC. Assignment requires roles:manage."
      />
      <RolesCatalogPanel orgId={orgId} />
    </div>
  );
}
