import { getAppNav, type NavItem } from '@/config/navigation';
import { ROUTES } from '@/config/routes';
import { FEATURE_FLAGS, type FeatureFlags } from '@/config/feature-flags';

export interface CommandEntry {
  id: string;
  label: string;
  href: string;
  keywords?: string;
  group: 'Navigate' | 'Settings';
}

function navToCommand(item: NavItem): CommandEntry {
  return {
    id: `nav-${item.id}`,
    label: item.label,
    href: item.href,
    keywords: item.id,
    group: item.section === 'manage' ? 'Settings' : 'Navigate',
  };
}

/** Commands derived from ROUTES + filtered nav — no duplicate path literals. */
export function buildCommandRegistry(
  permissions?: ReadonlySet<string> | null,
  flags: FeatureFlags = FEATURE_FLAGS,
): CommandEntry[] {
  const fromNav = getAppNav(flags, permissions).map(navToCommand);
  const seen = new Set(fromNav.map((c) => c.href));

  const extras: CommandEntry[] = [];
  if (!seen.has(ROUTES.settingsBilling)) {
    extras.push({
      id: 'settings-billing',
      label: 'Billing settings',
      href: ROUTES.settingsBilling,
      keywords: 'billing invoice plan',
      group: 'Settings',
    });
  }

  return [...fromNav, ...extras].sort((a, b) => a.label.localeCompare(b.label));
}
