'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { X } from 'lucide-react';
import { getAppNav, NAV_SECTIONS, isNavActive } from '@/config/navigation';
import { ROUTES } from '@/config/routes';
import { useFeatureFlags } from '@/components/providers/feature-flags-provider';
import { useActorPermissions } from '@/features/navigation/use-actor-permissions';
import { cn } from '@/lib/utils';
import { LogoMark } from '@/components/ui/logo';
import { Button } from '@/components/ui/button';

interface SideNavProps {
  open: boolean;
  onClose: () => void;
}

export function SideNav({ open, onClose }: SideNavProps) {
  const pathname = usePathname();
  const featureFlags = useFeatureFlags();
  const permissions = useActorPermissions();
  const appNav = React.useMemo(
    () => getAppNav(featureFlags, permissions),
    [featureFlags, permissions],
  );

  return (
    <>
      <div
        className={cn(
          'fixed inset-0 z-40 transition-opacity lg:hidden',
          open ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
        style={{
          backgroundColor:
            'color-mix(in srgb, var(--joborc-color-fg) 40%, transparent)',
        }}
        onClick={onClose}
        aria-hidden
      />
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-sidebar flex-col bg-sidebar text-sidebar-fg transition-transform lg:sticky lg:top-0 lg:h-screen lg:shrink-0 lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex h-topbar items-center justify-between px-3">
          <Link href={ROUTES.app} className="flex items-center gap-2" onClick={onClose}>
            <LogoMark size={26} />
            <span className="text-sm font-semibold tracking-tight text-sidebar-fg">JobOrc</span>
          </Link>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6 text-sidebar-fg hover:bg-sidebar-hover lg:hidden"
            onClick={onClose}
            aria-label="Close navigation"
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>

        <nav className="flex-1 overflow-y-auto px-2 pb-6">
          {NAV_SECTIONS.map((section) => {
            const items = appNav.filter((n) => n.section === section.id);
            return (
              <div key={section.id} className="mb-3.5">
                <p className="mb-1 px-2 text-[10px] font-mono font-semibold uppercase tracking-wider text-fg-muted">
                  {section.label}
                </p>
                <ul className="space-y-0.5">
                  {items.map((item) => {
                    const active = isNavActive(pathname, item.href);
                    const Icon = item.icon;
                    return (
                      <li key={item.id}>
                        <Link
                          href={item.href}
                          onClick={onClose}
                          className={cn(
                            // Snap active bg — transition-colors fades brand on the prior item.
                            'flex items-center gap-2 rounded-md px-2 py-1.5 text-xs font-medium',
                            active
                              ? 'bg-sidebar-active text-brand-fg font-semibold'
                              : 'text-sidebar-fg/70 hover:bg-sidebar-hover hover:text-sidebar-fg',
                          )}
                        >
                          <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden />
                          <span className="truncate">{item.label}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
