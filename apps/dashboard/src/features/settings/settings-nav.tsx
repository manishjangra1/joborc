'use client';

import * as React from 'react';
import { SETTINGS_NAV_GROUPS, type SettingsSectionId } from '@/config/settings';
import { cn } from '@/lib/utils';

interface SettingsNavProps {
  activeSection: SettingsSectionId;
  onSelectSection: (section: SettingsSectionId) => void;
  className?: string;
}

export function SettingsNav({
  activeSection,
  onSelectSection,
  className,
}: SettingsNavProps) {
  return (
    <nav className={cn('flex flex-col gap-4', className)} aria-label="Settings Navigation">
      {/* Mobile Horizontal Tabs Selector */}
      <div className="flex sm:hidden overflow-x-auto pb-1 gap-1 border-b border-border">
        {SETTINGS_NAV_GROUPS.flatMap((g) => g.items).map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectSection(item.id)}
              className={cn(
                'flex items-center gap-2 whitespace-nowrap rounded-md px-2.5 py-1.5 text-[13px] font-medium transition-colors',
                isActive
                  ? item.danger
                    ? 'bg-danger/10 text-danger font-semibold'
                    : 'bg-surface-elevated text-fg font-semibold'
                  : item.danger
                  ? 'text-danger/70 hover:bg-danger/5 hover:text-danger'
                  : 'text-fg-secondary hover:bg-surface-elevated/60 hover:text-fg'
              )}
            >
              <Icon
                className={cn(
                  'h-4 w-4 shrink-0',
                  isActive
                    ? item.danger
                      ? 'text-danger'
                      : 'text-fg'
                    : item.danger
                    ? 'text-danger/60'
                    : 'text-fg-muted'
                )}
                aria-hidden
              />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Desktop Grouped Sidebar Navigation (Matches Global Sidebar Pattern) */}
      <div className="hidden sm:flex flex-col gap-4">
        {SETTINGS_NAV_GROUPS.map((group) => (
          <div key={group.id} className="space-y-1">
            <p className="mb-1.5 px-2.5 text-[10px] font-mono font-semibold uppercase tracking-wider text-fg-muted">
              {group.label}
            </p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeSection === item.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => onSelectSection(item.id)}
                      className={cn(
                        'flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[13px] font-medium transition-colors text-left',
                        isActive
                          ? item.danger
                            ? 'bg-danger/10 text-danger font-semibold'
                            : 'bg-surface-elevated text-fg font-semibold'
                          : item.danger
                          ? 'text-danger/70 hover:bg-danger/5 hover:text-danger'
                          : 'text-fg-secondary hover:bg-surface-elevated/60 hover:text-fg'
                      )}
                    >
                      <Icon
                        className={cn(
                          'h-4 w-4 shrink-0',
                          isActive
                            ? item.danger
                              ? 'text-danger'
                              : 'text-fg'
                            : item.danger
                            ? 'text-danger/60'
                            : 'text-fg-muted'
                        )}
                        aria-hidden
                      />
                      <span className="truncate">{item.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </nav>
  );
}
