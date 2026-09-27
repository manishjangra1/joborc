export interface RoleCatalogEntry {
  name: string;
  permissions: string[];
}

export interface InviteRoleOption {
  value: string;
  label: string;
}

function labelForRole(name: string): string {
  return name.charAt(0).toUpperCase() + name.slice(1);
}

/**
 * Invite options from the server role catalog.
 * Owner is never offered — ownership transfer is a separate command.
 * When the catalog or actor permissions are unknown, only `member` is offered.
 */
export function assignableInviteRoles(
  catalog: RoleCatalogEntry[] | undefined,
  actorPermissions: ReadonlySet<string> | undefined,
): InviteRoleOption[] {
  const fallback: InviteRoleOption[] = [{ value: 'member', label: 'Member' }];
  if (!catalog || !actorPermissions || actorPermissions.size === 0) return fallback;
  const roles = catalog
    .filter((role) => role.name !== 'owner')
    .filter((role) => role.permissions.every((permission) => actorPermissions.has(permission)))
    .map((role) => ({ value: role.name, label: labelForRole(role.name) }));
  return roles.length > 0 ? roles : fallback;
}
