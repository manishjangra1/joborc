'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Shield,
  ShieldCheck,
  Laptop,
  Lock,
  Download,
} from 'lucide-react';
import { settingsCopy } from '@/config/settings';
import type { UserProfileData } from './types';

interface UserSummaryBarProps {
  user: UserProfileData | null;
  /** Membership role in the active organization (not an account-level title). */
  orgRole?: string | null;
  activeSessionsCount?: number;
  onExportInfo?: () => void;
}

export function UserSummaryBar({
  user,
  orgRole,
  activeSessionsCount = 1,
  onExportInfo,
}: UserSummaryBarProps) {
  const displayName = user?.displayName || user?.email?.split('@')[0] || 'User';
  const initials = displayName
    .split(' ')
    .map((n) => n[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase() || 'U';
  const roleLabel = orgRole?.trim() || null;

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-3 sm:flex-row sm:items-center sm:justify-between sm:p-3.5">
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--joborc-radius-sm)] border border-border bg-surface-elevated text-fg font-mono font-semibold text-xs text-brand shadow-sm">
          {initials}
        </div>

        <div className="min-w-0 space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate text-sm font-semibold text-fg sm:text-base">
              {displayName}
            </h2>
            {roleLabel ? (
              <Badge
                variant="default"
                className="capitalize text-[10px] font-mono bg-surface-elevated text-fg-secondary border border-border"
              >
                {roleLabel === 'owner' ? (
                  <ShieldCheck className="h-3 w-3 mr-1 text-fg-muted" />
                ) : (
                  <Shield className="h-3 w-3 mr-1 text-fg-muted" />
                )}
                {roleLabel}
              </Badge>
            ) : null}
          </div>

          <p className="text-xs text-fg-muted truncate max-w-[280px] sm:max-w-md">
            {user?.email || '—'}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2.5 pt-2 sm:pt-0 border-t border-border/50 sm:border-0">
        <div className="flex flex-wrap items-center gap-2 text-xs text-fg-muted">
          <span className="inline-flex items-center gap-1 rounded bg-surface-elevated px-2 py-0.5 font-mono text-[11px] text-fg-secondary border border-border">
            <Laptop className="h-3 w-3 text-fg-muted" />
            <span>
              {activeSessionsCount} {activeSessionsCount === 1 ? 'session' : 'sessions'}
            </span>
          </span>

          <span className="inline-flex items-center gap-1 rounded bg-surface-elevated px-2 py-0.5 font-mono text-[11px] text-fg-secondary border border-border">
            <Lock className="h-3 w-3 text-fg-muted" />
            <span>Passkey / Password</span>
          </span>
        </div>

        {onExportInfo ? (
          <Button
            variant="outline"
            size="sm"
            onClick={onExportInfo}
            className="h-8 px-2.5 text-xs text-fg hover:bg-surface-elevated font-mono"
          >
            <Download className="h-3.5 w-3.5 mr-1 text-fg-muted" />
            {settingsCopy.summary.exportData}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
