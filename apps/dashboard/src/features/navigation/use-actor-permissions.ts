'use client';

import { useQuery } from '@tanstack/react-query';
import { useTenant } from '@/components/providers/tenant-provider';
import { orgsApi } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';

export function permissionsForRole(
  catalog: Array<{ name: string; permissions: string[] }>,
  role: string | undefined,
): Set<string> | null {
  if (!role) return null;
  const entry = catalog.find((item) => item.name === role);
  if (!entry) return null;
  return new Set(entry.permissions);
}

/**
 * Permissions for the active organization, derived from the server role catalog
 * and the current member's role. Null while loading. Empty when the catalog
 * cannot be read. Navigation hiding is not authorization.
 */
export function useActorPermissions(): ReadonlySet<string> | null {
  const { user, activeOrg } = useTenant();
  const orgId = activeOrg?.id;

  const rolesQuery = useQuery({
    queryKey: queryKeys.team.roles(orgId ?? ''),
    enabled: Boolean(orgId),
    queryFn: () => orgsApi.listRoles(orgId!),
  });
  const membersQuery = useQuery({
    queryKey: queryKeys.team.members(orgId ?? ''),
    enabled: Boolean(orgId),
    queryFn: async () =>
      (await orgsApi.listMembers(orgId!)) as Array<{
        userId?: string;
        id?: string;
        role?: string;
        email?: string;
        user?: { email?: string };
      }>,
  });

  if (!orgId) return null;
  if (rolesQuery.isLoading || membersQuery.isLoading) return null;
  if (rolesQuery.isError || membersQuery.isError) return new Set();

  const members = membersQuery.data ?? [];
  const actor = members.find((member) => {
    const userId = member.userId || member.id;
    if (user?.id && userId === user.id) return true;
    const email = member.user?.email || member.email;
    return Boolean(user?.email && email && email.toLowerCase() === user.email.toLowerCase());
  });
  return permissionsForRole(rolesQuery.data ?? [], actor?.role) ?? new Set();
}
