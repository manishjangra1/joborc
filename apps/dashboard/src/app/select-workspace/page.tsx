'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Building2,
  ChevronRight,
  FolderGit2,
  LogOut,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { useTenant } from '@/components/providers/tenant-provider';
import { authApi, orgsApi } from '@/lib/api';
import { pageCopy } from '@/config/copy';
import { Logo } from '@/components/ui/logo';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { CreateOrganizationModal } from '@/components/modals/create-organization-modal';
import { CreateProjectModal } from '@/components/modals/create-project-modal';
import { cn } from '@/lib/utils';

interface OrgWithProjects {
  id: string;
  name: string;
  slug: string;
  role?: string;
  projects: Array<{ id: string; name: string; slug: string; organizationId: string }>;
}

export default function SelectWorkspacePage() {
  const router = useRouter();
  const { user, setActiveOrgId, refresh } = useTenant();

  const [orgsList, setOrgsList] = useState<OrgWithProjects[]>([]);
  const [selectedOrgId, setSelectedOrgId] = useState<string | null>(null);
  const [initialLoading, setInitialLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createOrgOpen, setCreateOrgOpen] = useState(false);
  const [createProjectOrgId, setCreateProjectOrgId] = useState<string | null>(null);

  const fetchWorkspaces = useCallback(async (isInitial = false, targetOrgIdToSelect?: string) => {
    try {
      if (isInitial) {
        setInitialLoading(true);
      } else {
        setIsUpdating(true);
      }
      setError(null);
      const rawOrgs = await orgsApi.list();
      const loadedOrgs: OrgWithProjects[] = await Promise.all(
        rawOrgs.map(async (org) => {
          try {
            const projects = await orgsApi.getProjects(org.id);
            return { ...org, projects: projects || [] };
          } catch {
            return { ...org, projects: [] };
          }
        }),
      );
      setOrgsList(loadedOrgs);

      // Select target organization or preserve current selection or pick first
      setSelectedOrgId((prevSelected) => {
        if (targetOrgIdToSelect && loadedOrgs.some((o) => o.id === targetOrgIdToSelect)) {
          return targetOrgIdToSelect;
        }
        if (prevSelected && loadedOrgs.some((o) => o.id === prevSelected)) {
          return prevSelected;
        }
        return loadedOrgs[0]?.id || null;
      });
    } catch (err: unknown) {
      const msg =
        err && typeof err === 'object' && 'userMessage' in err
          ? String((err as { userMessage?: string }).userMessage)
          : err instanceof Error
            ? err.message
            : 'Failed to load organizations.';
      setError(msg);
      if (isInitial) {
        setOrgsList([]);
        setSelectedOrgId(null);
      }
    } finally {
      if (isInitial) {
        setInitialLoading(false);
      }
      setIsUpdating(false);
    }
  }, []);

  useEffect(() => {
    fetchWorkspaces(true);
  }, [fetchWorkspaces]);

  const handleSelectWorkspace = async (orgId: string, projectId: string | null) => {
    await setActiveOrgId(orgId, { projectId });
    router.push('/app');
  };

  const handleLogout = async () => {
    try {
      await authApi.logout();
    } catch {
      // ignore
    }
    router.push('/login');
  };

  const displayName = user?.displayName || user?.email?.split('@')[0] || 'User';
  const initials = displayName.slice(0, 1).toUpperCase();

  const selectedOrg = orgsList.find((o) => o.id === selectedOrgId) || orgsList[0] || null;
  const createProjectOrg = orgsList.find((o) => o.id === createProjectOrgId) || selectedOrg;

  return (
    <div className="flex min-h-screen flex-col bg-bg text-fg">
      {/* Top Application Header */}
      <header className="sticky top-0 z-30 flex h-topbar items-center justify-between border-b border-border bg-surface px-4 sm:px-6 lg:px-8 xl:px-12">
        <div className="flex items-center gap-3">
          <Logo markSize={28} />
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <ThemeToggle variant="outline" className="border-border" />

          <div className="flex items-center gap-2 rounded-[var(--jobinn-radius-sm)] border border-border bg-surface-elevated px-2.5 py-1.5">
            <div
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-fg text-[11px] font-semibold text-surface"
              aria-hidden
            >
              {initials}
            </div>
            <div className="hidden flex-col sm:flex">
              <span className="max-w-[140px] truncate text-xs font-medium text-fg leading-tight">
                {displayName}
              </span>
              {user?.email ? (
                <span className="max-w-[140px] truncate font-mono text-[10px] text-fg-muted leading-tight">
                  {user.email}
                </span>
              ) : null}
            </div>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={handleLogout}
            className="text-fg-secondary hover:text-danger hover:bg-danger/10"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Sign out</span>
          </Button>
        </div>
      </header>

      {/* Main Two-Pane Workspace Canvas */}
      <main id="main" className="flex-1 px-4 py-8 sm:px-6 lg:px-8 xl:px-12">
        <div className="w-full max-w-7xl 2xl:max-w-[1500px] space-y-6">
          {/* Page Header */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between border-b border-border/60 pb-6">
            <div className="space-y-1">
              <h1 className="text-2xl font-semibold tracking-tight text-fg">
                {pageCopy.selectWorkspace.title}
              </h1>
              <p className="text-sm text-fg-secondary">
                {pageCopy.selectWorkspace.description}
              </p>
            </div>

            <div className="flex items-center gap-3 self-start sm:self-center">
              {isUpdating ? (
                <div className="flex items-center gap-1.5 text-xs text-fg-muted">
                  <RefreshCw className="h-3 w-3 animate-spin" />
                  <span>Syncing…</span>
                </div>
              ) : null}
              <Button variant="primary" size="sm" onClick={() => setCreateOrgOpen(true)}>
                <Plus className="h-3.5 w-3.5" />
                New organization
              </Button>
            </div>
          </div>

          {/* Initial Loading Skeleton */}
          {initialLoading ? (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Left Pane Skeleton */}
              <div className="lg:col-span-4 space-y-3">
                <div className="flex items-center justify-between pb-1">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-7 w-20" />
                </div>
                {[0, 1].map((i) => (
                  <div key={i} className="rounded-[var(--jobinn-radius-sm)] border border-border bg-surface p-4 space-y-2">
                    <div className="flex items-center gap-2.5">
                      <Skeleton className="h-7 w-7 rounded" />
                      <Skeleton className="h-4 w-28" />
                    </div>
                    <Skeleton className="h-3 w-36" />
                  </div>
                ))}
              </div>

              {/* Right Pane Skeleton */}
              <div className="lg:col-span-8 rounded-[var(--jobinn-radius-sm)] border border-border bg-surface p-6 space-y-5">
                <div className="flex items-center justify-between border-b border-border pb-4">
                  <div className="space-y-1.5">
                    <Skeleton className="h-5 w-48" />
                    <Skeleton className="h-3.5 w-32" />
                  </div>
                  <Skeleton className="h-8 w-28" />
                </div>
                <div className="space-y-3">
                  <Skeleton className="h-16 w-full rounded" />
                  <Skeleton className="h-16 w-full rounded" />
                </div>
              </div>
            </div>
          ) : null}

          {/* Error State */}
          {!initialLoading && error ? (
            <div className="rounded-[var(--jobinn-radius-sm)] border border-danger/30 bg-surface p-6 shadow-sm">
              <div className="space-y-3">
                <p className="text-sm font-medium text-danger">{error}</p>
                <Button variant="outline" size="sm" onClick={() => fetchWorkspaces(true)}>
                  Try again
                </Button>
              </div>
            </div>
          ) : null}

          {/* Empty Account (0 Organizations) */}
          {!initialLoading && !error && orgsList.length === 0 ? (
            <EmptyState
              icon={<Building2 className="h-8 w-8" />}
              title="No organizations yet"
              description="Create an organization to isolate billing, members, queues, and projects."
              action={
                <Button variant="primary" size="sm" onClick={() => setCreateOrgOpen(true)}>
                  <Plus className="h-3.5 w-3.5" />
                  Create organization
                </Button>
              }
            />
          ) : null}

          {/* Two-Pane Layout: Left Orgs List / Right Projects Panel */}
          {!initialLoading && !error && orgsList.length > 0 ? (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
              {/* Left Pane: Organizations List */}
              <aside className="lg:col-span-4 space-y-3">
                <div className="flex items-center justify-between pb-1">
                  <div className="flex items-center gap-2">
                    <h2 className="text-xs font-mono font-semibold uppercase tracking-wider text-fg-muted">
                      Organizations
                    </h2>
                    <span className="rounded bg-surface-elevated px-1.5 py-0.5 font-mono text-[10px] text-fg-muted border border-border">
                      {orgsList.length}
                    </span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setCreateOrgOpen(true)}
                    className="h-7 px-2 text-xs text-fg-secondary hover:text-fg"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>New org</span>
                  </Button>
                </div>

                <div className="space-y-2">
                  {orgsList.map((org) => {
                    const isSelected = selectedOrg?.id === org.id;
                    const count = org.projects.length;
                    return (
                      <button
                        key={org.id}
                        type="button"
                        onClick={() => setSelectedOrgId(org.id)}
                        className={cn(
                          'group flex w-full items-start justify-between gap-3 rounded-[var(--jobinn-radius-sm)] border p-3.5 text-left transition-all',
                          isSelected
                            ? 'border-fg bg-surface shadow-sm ring-1 ring-fg/10'
                            : 'border-border bg-surface-elevated/40 hover:border-border-strong hover:bg-surface',
                        )}
                        aria-pressed={isSelected}
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <div
                            className={cn(
                              'flex h-8 w-8 shrink-0 items-center justify-center rounded border transition-colors',
                              isSelected
                                ? 'border-fg/30 bg-surface-elevated text-fg'
                                : 'border-border bg-surface text-fg-muted group-hover:text-fg',
                            )}
                          >
                            <Building2 className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="truncate text-sm font-semibold text-fg leading-tight">
                                {org.name}
                              </p>
                              {org.role ? (
                                <Badge variant="neutral" className="text-[9px] font-mono uppercase px-1 py-0">
                                  {org.role}
                                </Badge>
                              ) : null}
                            </div>
                            <p className="mt-1 flex items-center gap-1.5 font-mono text-xs text-fg-muted truncate">
                              <span>
                                {count} {count === 1 ? 'project' : 'projects'}
                              </span>
                              <span className="text-border">·</span>
                              <span className="truncate">{org.slug}</span>
                            </p>
                          </div>
                        </div>

                        <ChevronRight
                          className={cn(
                            'h-4 w-4 shrink-0 transition-transform mt-1',
                            isSelected
                              ? 'text-fg translate-x-0.5'
                              : 'text-fg-muted/60 group-hover:text-fg group-hover:translate-x-0.5',
                          )}
                        />
                      </button>
                    );
                  })}
                </div>
              </aside>

              {/* Right Pane: Selected Organization's Projects */}
              <div className="lg:col-span-8 rounded-[var(--jobinn-radius-sm)] border border-border bg-surface p-6 shadow-sm space-y-6">
                {selectedOrg ? (
                  <>
                    {/* Header for Selected Organization */}
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-5">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--jobinn-radius-sm)] border border-border bg-surface-elevated text-fg">
                          <Building2 className="h-5 w-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <h2 className="text-base font-semibold text-fg truncate">
                              {selectedOrg.name}
                            </h2>
                            {selectedOrg.role ? (
                              <Badge variant="neutral" className="text-[10px] font-mono uppercase">
                                {selectedOrg.role}
                              </Badge>
                            ) : null}
                          </div>
                          <p className="font-mono text-xs text-fg-muted mt-0.5">
                            {selectedOrg.projects.length}{' '}
                            {selectedOrg.projects.length === 1 ? 'project' : 'projects'}
                            <span className="mx-1.5 text-border">·</span>
                            <span>{selectedOrg.slug}</span>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-start sm:self-center">
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => setCreateProjectOrgId(selectedOrg.id)}
                        >
                          <Plus className="h-3.5 w-3.5" />
                          New project
                        </Button>
                      </div>
                    </div>

                    {/* Projects Content Area */}
                    <div>
                      {selectedOrg.projects.length === 0 ? (
                        <div className="py-12 text-center rounded-[var(--jobinn-radius-sm)] border border-dashed border-border bg-surface-elevated/20 p-6">
                          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded border border-border bg-surface text-fg-muted mb-3">
                            <FolderGit2 className="h-5 w-5" />
                          </div>
                          <p className="text-sm font-semibold text-fg">No projects yet</p>
                          <p className="mt-1 text-xs text-fg-muted max-w-sm mx-auto">
                            Create your first project in <span className="font-medium text-fg">{selectedOrg.name}</span> to start enqueuing and observing background jobs.
                          </p>
                          <div className="mt-4">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setCreateProjectOrgId(selectedOrg.id)}
                            >
                              <Plus className="h-3.5 w-3.5" />
                              Create project
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between pb-1">
                            <h3 className="text-xs font-mono font-semibold uppercase tracking-wider text-fg-muted">
                              Projects in {selectedOrg.name}
                            </h3>
                            <span className="text-xs font-mono text-fg-muted">
                              {selectedOrg.projects.length} total
                            </span>
                          </div>

                          <div className="grid grid-cols-1 gap-2.5">
                            {selectedOrg.projects.map((project) => (
                              <button
                                key={project.id}
                                type="button"
                                onClick={() => handleSelectWorkspace(selectedOrg.id, project.id)}
                                className="group flex w-full items-center justify-between gap-4 rounded-[var(--jobinn-radius-sm)] border border-border bg-surface-elevated/40 p-4 text-left transition-all hover:border-fg/40 hover:bg-surface-elevated focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-fg"
                                aria-label={`Open project ${project.name}`}
                              >
                                <div className="flex min-w-0 items-center gap-3">
                                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded border border-border bg-surface text-fg-muted transition-colors group-hover:text-fg group-hover:border-fg/30">
                                    <FolderGit2 className="h-4 w-4" />
                                  </div>
                                  <div className="min-w-0">
                                    <p className="truncate text-sm font-semibold text-fg group-hover:text-fg transition-colors">
                                      {project.name}
                                    </p>
                                    <p className="truncate font-mono text-xs text-fg-muted mt-0.5">
                                      {project.slug}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex shrink-0 items-center gap-1.5 text-xs font-mono font-medium text-fg-secondary group-hover:text-fg transition-colors">
                                  <span>Open console</span>
                                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-1" />
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="py-12 text-center text-xs text-fg-muted">
                    Select an organization from the left to view its projects.
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </div>
      </main>

      {/* Create Organization Modal */}
      <CreateOrganizationModal
        isOpen={createOrgOpen}
        onClose={() => setCreateOrgOpen(false)}
        onSuccess={async (newOrgId) => {
          setCreateOrgOpen(false);
          await refresh();
          await fetchWorkspaces(false, newOrgId);
        }}
      />

      {/* Create Project Modal */}
      <CreateProjectModal
        isOpen={Boolean(createProjectOrgId)}
        orgId={createProjectOrgId ?? undefined}
        orgName={createProjectOrg?.name}
        onClose={() => {
          setCreateProjectOrgId(null);
        }}
        onSuccess={async () => {
          const orgId = createProjectOrgId;
          setCreateProjectOrgId(null);
          await refresh();
          await fetchWorkspaces(false, orgId ?? undefined);
        }}
      />
    </div>
  );
}


