'use client';

import * as React from 'react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  User,
  ShieldCheck,
  Copy,
  Check,
  Laptop,
  Lock,
  Download,
  Key,
} from 'lucide-react';
import { settingsCopy } from '@/config/settings';
import type { UserProfileData } from './types';

interface UserSummaryBarProps {
  user: UserProfileData | null;
  activeSessionsCount?: number;
  onExportInfo?: () => void;
}

export function UserSummaryBar({
  user,
  activeSessionsCount = 1,
  onExportInfo,
}: UserSummaryBarProps) {
  const [copiedId, setCopiedId] = useState(false);

  const handleCopyId = () => {
    if (user?.id) {
      void navigator.clipboard.writeText(user.id);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 1500);
    }
  };

  const displayName = user?.displayName || user?.email?.split('@')[0] || 'Developer';
  const initials = displayName
    .split(' ')
    .map((n) => n[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase() || 'U';

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-3 sm:flex-row sm:items-center sm:justify-between sm:p-3.5">
      {/* Identity Profile */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--joborc-radius-sm)] border border-border bg-surface-elevated text-fg font-mono font-semibold text-xs text-brand shadow-sm">
          {initials}
        </div>

        <div className="min-w-0 space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate text-sm font-semibold text-fg sm:text-base">
              {displayName}
            </h2>
            <Badge variant="default" className="capitalize text-[10px] font-mono bg-surface-elevated text-fg-secondary border border-border">
              <User className="h-3 w-3 mr-1 text-fg-muted" />
              {user?.role || 'Developer'}
            </Badge>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-fg-secondary">
            <span className="text-fg-muted truncate max-w-[220px] sm:max-w-xs">{user?.email || '—'}</span>

            <span className="text-border-strong hidden sm:inline">·</span>

            <button
              type="button"
              onClick={handleCopyId}
              className="group inline-flex items-center gap-1 font-mono text-[11px] text-fg-muted hover:text-fg transition-colors"
              title="Copy User ID"
            >
              <span>id: <span className="text-fg">{user?.id ? `${user.id.slice(0, 10)}…` : '—'}</span></span>
              {copiedId ? (
                <Check className="h-3 w-3 text-emerald-500" />
              ) : (
                <Copy className="h-2.5 w-2.5 opacity-0 group-hover:opacity-100 transition-opacity" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Stats & Actions */}
      <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2.5 pt-2 sm:pt-0 border-t border-border/50 sm:border-0">
        <div className="flex flex-wrap items-center gap-2 text-xs text-fg-muted">
          <span className="inline-flex items-center gap-1 rounded bg-surface-elevated px-2 py-0.5 font-mono text-[11px] text-fg-secondary border border-border">
            <Laptop className="h-3 w-3 text-fg-muted" />
            <span>{activeSessionsCount} {activeSessionsCount === 1 ? 'session' : 'sessions'}</span>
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
