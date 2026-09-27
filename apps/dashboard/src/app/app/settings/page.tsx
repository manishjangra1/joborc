'use client';

import * as React from 'react';
import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useTenant } from '@/components/providers/tenant-provider';
import { useFeatureFlags } from '@/components/providers/feature-flags-provider';
import {
  settingsCopy,
  isSettingsSectionId,
  type SettingsSectionId,
} from '@/config/settings';
import { operateCopy } from '@/config/operate';
import { ROUTES } from '@/config/routes';
import { authApi } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';
import { PageHeader } from '@/components/ui/page-header';
import {
  UserSummaryBar,
  SettingsNav,
  ProfilePanel,
  SecurityPanel,
  AppearancePanel,
  SessionsPanel,
  RolesPanel,
  DeveloperPanel,
  DangerZonePanel,
  DeleteAccountDialog,
} from '@/features/settings';
import { RefreshCw, KeyRound, Users } from 'lucide-react';
import { cn } from '@/lib/utils';

function SettingsPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const featureFlags = useFeatureFlags();
  const { user, activeOrg, isLoading: tenantLoading, refresh } = useTenant();
  const [activeSection, setActiveSection] = useState<SettingsSectionId>('profile');
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  useEffect(() => {
    const section = searchParams.get('section');
    if (!isSettingsSectionId(section)) return;
    if (section === 'roles' && !featureFlags.enterpriseRbac) {
      setActiveSection('profile');
      return;
    }
    setActiveSection(section);
  }, [searchParams, featureFlags.enterpriseRbac]);

  const sessionsQuery = useQuery({
    queryKey: queryKeys.auth.sessions(user?.id ?? ''),
    queryFn: async () => {
      const res = await authApi.listSessions();
      return Array.isArray(res) ? res : [];
    },
    enabled: Boolean(user?.id),
  });

  const isSyncing = tenantLoading || sessionsQuery.isFetching;

  const handleSelectSection = (section: SettingsSectionId) => {
    setActiveSection(section);
    const url =
      section === 'profile'
        ? ROUTES.settings
        : `${ROUTES.settings}?section=${section}`;
    router.replace(url, { scroll: false });
  };

  const handleRefresh = async () => {
    await Promise.all([refresh(), sessionsQuery.refetch()]);
  };

  const handleExportData = () => {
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
    a.download = `joborc-account-export-${user?.id || 'profile'}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDeleteAccount = async () => {
    try {
      await authApi.revokeAllSessions();
      await authApi.logout();
    } finally {
      router.push(ROUTES.login);
    }
  };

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
      <PageHeader
        title={settingsCopy.page.title}
        description={settingsCopy.page.description}
        actions={
          <>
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
                  isSyncing ? 'animate-spin text-brand' : 'text-fg-muted',
                )}
              />
              <span>{isSyncing ? 'Syncing…' : operateCopy.common.refresh}</span>
            </Button>

            <Link
              href={ROUTES.apiKeys}
              className="inline-flex items-center gap-1.5 rounded-[var(--joborc-radius-sm)] border border-border bg-surface px-3 py-1.5 text-xs text-fg hover:bg-surface-elevated transition-colors"
            >
              <KeyRound className="h-3.5 w-3.5 text-fg-muted" />
              <span>API Keys</span>
            </Link>

            <Link
              href={ROUTES.organizations}
              className="inline-flex items-center gap-1.5 rounded-[var(--joborc-radius-sm)] border border-border bg-surface px-3 py-1.5 text-xs text-fg hover:bg-surface-elevated transition-colors"
            >
              <Users className="h-3.5 w-3.5 text-fg-muted" />
              <span>Team</span>
            </Link>
          </>
        }
      />

      <UserSummaryBar
        user={user}
        orgRole={activeOrg?.role}
        activeSessionsCount={sessionsQuery.data?.length || 1}
        onExportInfo={handleExportData}
      />

      <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:gap-8">
        <div className="w-full sm:w-52 lg:w-60 shrink-0 sm:sticky sm:top-6">
          <SettingsNav
            activeSection={activeSection}
            onSelectSection={handleSelectSection}
          />
        </div>

        <main className="flex-1 min-w-0" role="tabpanel">
          {activeSection === 'profile' && (
            <ProfilePanel user={user} orgRole={activeOrg?.role} />
          )}
          {activeSection === 'security' && <SecurityPanel />}
          {activeSection === 'appearance' && <AppearancePanel />}
          {activeSection === 'sessions' && <SessionsPanel />}
          {activeSection === 'roles' && featureFlags.enterpriseRbac ? <RolesPanel /> : null}
          {activeSection === 'developer' && <DeveloperPanel />}
          {activeSection === 'danger' && (
            <DangerZonePanel onOpenDelete={() => setDeleteDialogOpen(true)} />
          )}
        </main>
      </div>

      <DeleteAccountDialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        userEmail={user?.email || ''}
        onConfirm={handleDeleteAccount}
      />
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-16 w-full rounded-lg" />
          <Skeleton className="h-96 w-full rounded-lg" />
        </div>
      }
    >
      <SettingsPageContent />
    </Suspense>
  );
}
