'use client';

import * as React from 'react';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useTenant } from '@/components/providers/tenant-provider';
import { settingsCopy, type SettingsSectionId } from '@/config/settings';
import { operateCopy } from '@/config/operate';
import { authApi } from '@/lib/api';
import {
  UserSummaryBar,
  SettingsNav,
  ProfilePanel,
  SecurityPanel,
  AppearancePanel,
  SessionsPanel,
  DeveloperPanel,
  DangerZonePanel,
  DeleteAccountDialog,
} from '@/features/settings';
import { RefreshCw, KeyRound, Users, Check } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function SettingsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, isLoading: tenantLoading, refresh } = useTenant();
  const [activeSection, setActiveSection] = useState<SettingsSectionId>('profile');
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // Active Sessions Query to display in summary bar
  const sessionsQuery = useQuery({
    queryKey: ['auth-sessions'],
    queryFn: async () => {
      const res = await authApi.listSessions();
      return Array.isArray(res) ? res : [];
    },
  });

  const isSyncing = tenantLoading || sessionsQuery.isFetching;

  const handleRefresh = async () => {
    await Promise.all([refresh(), sessionsQuery.refetch()]);
  };

  const handleExportData = () => {
    setIsExporting(true);
    const exportObject = {
      user: {
        id: user?.id,
        email: user?.email,
        displayName: user?.displayName,
        role: user?.role,
      },
      sessions: sessionsQuery.data || [],
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(exportObject, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jobinn-account-export-${user?.id || 'profile'}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setTimeout(() => setIsExporting(false), 1500);
  };

  const handleDeleteAccount = async () => {
    try {
      await authApi.revokeAllSessions();
      await authApi.logout();
    } finally {
      router.push('/login');
    }
  };

  // 1. Loading Skeleton State
  if (tenantLoading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-border/80">
          <div className="space-y-1">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-6 w-32" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-8 w-20" />
            <Skeleton className="h-8 w-28" />
          </div>
        </div>
        <Skeleton className="h-16 w-full rounded-lg" />
        <div className="flex flex-col sm:flex-row gap-6">
          <Skeleton className="h-48 w-full sm:w-52 rounded-lg" />
          <Skeleton className="h-96 flex-1 rounded-lg" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Standard Jobinn Page Header */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-border/80 pb-3">
        <div>
          <div className="flex items-center gap-2 text-xs text-fg-muted font-mono mb-0.5">
            <span>app</span>
            <span>/</span>
            <span className="text-fg-secondary">settings</span>
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-fg">
            {settingsCopy.page.title}
          </h1>
          <p className="text-xs text-fg-muted">
            {settingsCopy.page.description}
          </p>
        </div>

        {/* Primary Page Header Actions */}
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={isSyncing}
            className="h-8 gap-1.5 px-2.5 text-xs font-mono"
          >
            <RefreshCw
              className={cn(
                'h-3 w-3',
                isSyncing ? 'animate-spin text-brand' : 'text-fg-muted'
              )}
            />
            <span>{isSyncing ? 'Syncing…' : operateCopy.common.refresh}</span>
          </Button>

          <Link
            href="/app/settings/api-keys"
            className="inline-flex items-center gap-1.5 rounded-[var(--jobinn-radius-sm)] border border-border bg-surface px-3 py-1.5 text-xs text-fg hover:bg-surface-elevated transition-colors"
          >
            <KeyRound className="h-3.5 w-3.5 text-fg-muted" />
            <span>API Keys</span>
          </Link>

          <Link
            href="/app/organizations"
            className="inline-flex items-center gap-1.5 rounded-[var(--jobinn-radius-sm)] border border-border bg-surface px-3 py-1.5 text-xs text-fg hover:bg-surface-elevated transition-colors"
          >
            <Users className="h-3.5 w-3.5 text-fg-muted" />
            <span>Team</span>
          </Link>
        </div>
      </header>

      {/* 1. Unified User Identity Summary Bar */}
      <UserSummaryBar
        user={user}
        activeSessionsCount={sessionsQuery.data?.length || 1}
        onExportInfo={handleExportData}
      />

      {/* 2. Two-Column Settings Layout */}
      <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:gap-8">
        {/* Left: Categorized Group Navigation */}
        <div className="w-full sm:w-52 lg:w-60 shrink-0 sm:sticky sm:top-6">
          <SettingsNav
            activeSection={activeSection}
            onSelectSection={setActiveSection}
          />
        </div>

        {/* Right: Active Settings Panel */}
        <main className="flex-1 min-w-0" role="tabpanel">
          {activeSection === 'profile' && <ProfilePanel user={user} />}
          {activeSection === 'security' && <SecurityPanel />}
          {activeSection === 'appearance' && <AppearancePanel />}
          {activeSection === 'sessions' && <SessionsPanel />}
          {activeSection === 'developer' && <DeveloperPanel />}
          {activeSection === 'danger' && (
            <DangerZonePanel onOpenDelete={() => setDeleteDialogOpen(true)} />
          )}
        </main>
      </div>

      {/* Account Deletion Confirmation Dialog */}
      <DeleteAccountDialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        userEmail={user?.email || ''}
        onConfirm={handleDeleteAccount}
      />
    </div>
  );
}
