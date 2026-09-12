'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Building2,
  ChevronRight,
  FolderGit2,
  Layers,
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
import { PageHeader } from '@/components/ui/page-header';
import { Skeleton } from '@/components/ui/skeleton';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { CreateOrganizationModal } from '@/components/modals/create-organization-modal';
import { CreateProjectModal } from '@/components/modals/create-project-modal';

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
  const [initialLoading, setInitialLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createOrgOpen, setCreateOrgOpen] = useState(false);
  const [createProjectOrgId, setCreateProjectOrgId] = useState<string | null>(null);

  const fetchWorkspaces = useCallback(async (isInitial = false) => {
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
  const createProjectOrg = orgsList.find((o) => o.id === createProjectOrgId);

  return (
    <div className="flex min-h-screen flex-col bg-bg text-fg">
      {/* Top Application Header */}
      <header className="sticky top-0 z-30 flex h-topbar items-center justify-between border-b border-border bg-surface px-4 sm:px-6">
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
              <span className="max-w-[130px] truncate text-xs font-medium text-fg leading-tight">
                {displayName}
              </span>
              {user?.email ? (
                <span className="max-w-[130px] truncate font-mono text-[10px] text-fg-muted leading-tight">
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

      {/* Main Workspace Selection Area */}
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6">
        <PageHeader
          title={pageCopy.selectWorkspace.title}
          description={pageCopy.selectWorkspace.description}
          actions={
            <div className="flex items-center gap-2">
              {isUpdating ? (
                <div className="flex items-center gap-1.5 text-xs text-fg-muted animate-pulse">
                  <RefreshCw className="h-3 w-3 animate-spin" />
                  <span>Syncing…</span>
                </div>
              ) : null}
              <Button variant="primary" size="sm" onClick={() => setCreateOrgOpen(true)}>
                <Plus className="h-3.5 w-3.5" />
                New organization
              </Button>
            </div>
          }
        />

        {/* Initial Loading Skeleton */}
        {initialLoading ? (
          <div className="space-y-6">
            {[0, 1].map((i) => (
              <div
                key={i}
                className="overflow-hidden rounded-[var(--jobinn-radius-sm)] border border-border bg-surface"
              >
                <div className="flex items-center justify-between border-b border-border bg-surface-elevated/40 p-4 sm:px-6">
                  <div className="flex items-center gap-3">
                    <Skeleton className="h-9 w-9 rounded-[var(--jobinn-radius-sm)]" />
                    <div className="space-y-1.5">
                      <Skeleton className="h-4 w-40" />
                      <Skeleton className="h-3 w-24" />
                    </div>
                  </div>
                  <Skeleton className="h-8 w-28 rounded-[var(--jobinn-radius-sm)]" />
                </div>
                <div className="divide-y divide-border">
                  <div className="flex items-center justify-between p-4 sm:px-6">
                    <div className="flex items-center gap-3">
                      <Skeleton className="h-7 w-7 rounded-[var(--jobinn-radius-sm)]" />
                      <div className="space-y-1">
                        <Skeleton className="h-3.5 w-32" />
                        <Skeleton className="h-2.5 w-20" />
                      </div>
                    </div>
                    <Skeleton className="h-4 w-20" />
                  </div>
                </div>
              </div>
            ))}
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

        {/* Empty Organizations List */}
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

        {/* Organizations & Projects Structured Surface */}
        {!initialLoading && !error && orgsList.length > 0 ? (
          <div className="space-y-6">
            {orgsList.map((org) => {
              const projectCount = org.projects.length;
              return (
                <section
                  key={org.id}
                  aria-labelledby={`org-heading-${org.id}`}
                  className="overflow-hidden rounded-[var(--jobinn-radius-sm)] border border-border bg-surface shadow-sm transition-colors"
                >
                  {/* Organization Header */}
                  <div className="flex flex-col gap-3 border-b border-border bg-surface-elevated/40 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--jobinn-radius-sm)] border border-border bg-surface text-fg-secondary">
                        <Building2 className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2
                            id={`org-heading-${org.id}`}
                            className="truncate text-sm font-semibold tracking-tight text-fg sm:text-base"
                          >
                            {org.name}
                          </h2>
                          {org.role ? (
                            <Badge variant="neutral" className="text-[10px] font-mono uppercase">
                              {org.role}
                            </Badge>
                          ) : null}
                        </div>
                        <p className="flex items-center gap-1.5 text-xs text-fg-muted">
                          <span>
                            {projectCount} {projectCount === 1 ? 'project' : 'projects'}
                          </span>
                          <span className="text-border">·</span>
                          <span className="font-mono text-[11px] text-fg-secondary">{org.slug}</span>
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCreateProjectOrgId(org.id)}
                      >
                        <Plus className="h-3.5 w-3.5" />
                        New project
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleSelectWorkspace(org.id, null)}
                        className="text-fg-secondary hover:text-fg"
                      >
                        <Layers className="h-3.5 w-3.5" />
                        All projects
                        <ArrowRight className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>

                  {/* Projects List or Empty State */}
                  <div>
                    {projectCount === 0 ? (
                      <div className="px-5 py-8 text-center">
                        <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-[var(--jobinn-radius-sm)] border border-dashed border-border bg-surface-elevated text-fg-muted mb-2.5">
                          <FolderGit2 className="h-4 w-4" />
                        </div>
                        <p className="text-xs font-medium text-fg">No projects yet</p>
                        <p className="mt-0.5 text-xs text-fg-muted max-w-sm mx-auto">
                          Create your first project to start enqueuing and monitoring background jobs.
                        </p>
                        <div className="mt-3">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setCreateProjectOrgId(org.id)}
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Create project
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <ul className="divide-y divide-border">
                        {org.projects.map((project) => (
                          <li key={project.id}>
                            <button
                              type="button"
                              onClick={() => handleSelectWorkspace(org.id, project.id)}
                              className="group flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-fg sm:px-5"
                              aria-label={`Open project ${project.name}`}
                            >
                              <div className="flex min-w-0 items-center gap-3">
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--jobinn-radius-sm)] border border-border bg-surface text-fg-muted transition-colors group-hover:border-fg/20 group-hover:text-fg">
                                  <FolderGit2 className="h-4 w-4" />
                                </div>
                                <div className="min-w-0">
                                  <p className="truncate text-xs font-semibold text-fg sm:text-sm">
                                    {project.name}
                                  </p>
                                  <p className="truncate font-mono text-[11px] text-fg-muted">
                                    {project.slug}
                                  </p>
                                </div>
                              </div>

                              <div className="flex shrink-0 items-center gap-2">
                                <span className="text-xs font-medium text-fg-muted transition-colors group-hover:text-fg">
                                  Open console
                                </span>
                                <ChevronRight className="h-4 w-4 text-fg-muted transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-fg" />
                              </div>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        ) : null}
      </main>

      {/* Create Organization Modal */}
      <CreateOrganizationModal
        isOpen={createOrgOpen}
        onClose={() => setCreateOrgOpen(false)}
        onSuccess={async () => {
          setCreateOrgOpen(false);
          await refresh();
          await fetchWorkspaces(false);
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
          setCreateProjectOrgId(null);
          await refresh();
          await fetchWorkspaces(false);
        }}
      />
    </div>
  );
}

