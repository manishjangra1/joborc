export interface NavFilterItem {
  featureId?: string;
  permission?: string;
}

/**
 * `permissions === undefined` skips permission filtering.
 * `null` withholds permission-gated items until the actor is known.
 */
export function includeNavItem(
  item: NavFilterItem,
  flags: Readonly<Record<string, boolean>>,
  permissions?: ReadonlySet<string> | null,
): boolean {
  if (item.featureId && !flags[item.featureId]) return false;
  if (!item.permission || permissions === undefined) return true;
  if (permissions === null) return false;
  return permissions.has(item.permission);
}
