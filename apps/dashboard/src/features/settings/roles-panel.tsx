'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { NoOrganizationState } from '@/components/ui/no-organization-state';
import { Skeleton } from '@/components/ui/skeleton';
import { useTenant } from '@/components/providers/tenant-provider';
import { settingsCopy } from '@/config/settings';
import { RolesCatalogPanel } from '@/features/team/roles-catalog-panel';
import { Shield } from 'lucide-react';

export function RolesPanel() {
  const { activeOrg, isLoading } = useTenant();
  const orgId = activeOrg?.id;

  if (isLoading) {
    return <Skeleton className="h-48 w-full" />;
  }

  if (!orgId) {
    return <NoOrganizationState />;
  }

  return (
    <div className="space-y-6">
      <Card className="border-border bg-surface">
        <CardHeader className="border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-[var(--joborc-radius-sm)] border border-border bg-surface-elevated text-fg">
              <Shield className="h-3.5 w-3.5" />
            </div>
            <div>
              <CardTitle className="text-sm font-semibold tracking-tight text-fg sm:text-base">
                {settingsCopy.roles.title}
              </CardTitle>
              <CardDescription className="text-xs text-fg-muted mt-0.5">
                {settingsCopy.roles.description}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <RolesCatalogPanel orgId={orgId} embedded />
        </CardContent>
      </Card>
    </div>
  );
}
