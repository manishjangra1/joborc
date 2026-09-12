'use client';

import React, { useCallback, useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Building2,
  ChevronDown,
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
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);

  const userDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (userDropdownRef.current && !userDropdownRef.current.contains(event.target as Node)) {
        setUserDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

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
      {/* Top Application Header (Identical to /app topbar) */}
      <header className="sticky top-0 z-30 flex h-topbar items-center justify-between border-b border-border bg-surface px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <Logo markSize={28} />
        </div>

        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <ThemeToggle variant="outline" className="border-border" />

          {/* User Account Menu */}
          <div className="relative" ref={userDropdownRef}>
            <button
              type="button"
              onClick={() => setUserDropdownOpen(!userDropdownOpen)}
              className="flex items-center gap-2 rounded-[var(--jobinn-radius-sm)] border border-border bg-surface-elevated px-2.5 py-1.5 text-left text-xs transition-colors hover:bg-surface-elevated focus:outline-none"
              aria-expanded={userDropdownOpen}
              aria-label="User account menu"
            >
              <div
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-fg text-xs font-semibold text-surface"
                aria-hidden
              >
                {initials}
              </div>
              <div className="hidden text-left sm:block">
                <p className="max-w-[130px] truncate font-medium leading-tight text-fg">
                  {displayName}
                </p>
                {user?.email ? (
                  <p className="max-w-[130px] truncate font-mono text-[10px] leading-tight text-fg-muted">
                    {user.email}
                  </p>
                ) : null}
              </div>
              <ChevronDown
                className={`h-3.5 w-3.5 text-fg-muted transition-transform duration-150 ${
                  userDropdownOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {userDropdownOpen && (
              <div className="absolute right-0 top-full z-50 mt-2 w-64 rounded-[var(--jobinn-radius-sm)] border border-border bg-surface p-2 shadow-lg">
                <div className="border-b border-border px-2 py-1.5 pb-2">
                  <p className="text-xs font-semibold text-fg">{displayName}</p>
                  <p className="truncate font-mono text-[11px] text-fg-muted">
                    {user?.email || 'signed in'}
                  </p>
                </div>

                <div className="mt-2 space-y-0.5 pt-1">
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 rounded-[var(--jobinn-radius-sm)] px-2.5 py-1.5 text-left text-xs text-danger transition-colors hover:bg-danger/10"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Sign out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Area (Matches /app alignment & grid) */}
      <main id="main" className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
        <div className="mx-auto w-full max-w-7xl 2xl:max-w-[1500px] space-y-6">
          {/* Page Header */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between border-b border-border/60 pb-5">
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

          {/* Section Heading */}
          {!initialLoading && orgsList.length > 0 ? (
            <div className="flex items-center justify-between pt-1">
              <h2 className="text-xs font-mono font-semibold uppercase tracking-wider text-fg-muted">
                Organizations
              </h2>
              <span className="font-mono text-xs text-fg-muted">
                {orgsList.length} {orgsList.length === 1 ? 'organization' : 'organizations'}
              </span>
            </div>
          ) : null}

          {/* Initial Loading Skeleton */}
          {initialLoading ? (
            <div className="space-y-8">
              {[0, 1].map((i) => (
                <div key={i} className="space-y-3.5">
                  <div className="flex items-center gap-3 border-b border-border/40 pb-2.5">
                    <Skeleton className="h-7 w-7 rounded-[var(--jobinn-radius-sm)]" />
                    <Skeleton className="h-4 w-48" />
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {[0, 1, 2].map((j) => (
                      <div
                        key={j}
                        className="flex min-h-[130px] flex-col justify-between rounded-[var(--jobinn-radius-sm)] border border-border bg-surface p-4"
                      >
                        <div className="space-y-3">
                          <Skeleton className="h-8 w-8 rounded-[var(--jobinn-radius-sm)]" />
                          <div className="space-y-1.5">
                            <Skeleton className="h-4 w-32" />
                            <Skeleton className="h-3 w-24" />
                          </div>
                        </div>
                        <div className="border-t border-border/40 pt-3">
                          <Skeleton className="h-3 w-20" />
                        </div>
                      </div>
                    ))}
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

          {/* Empty Organizations State */}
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

          {/* Organization Resource Sections with Project Cards Grid */}
          {!initialLoading && !error && orgsList.length > 0 ? (
            <div className="space-y-8">
              {orgsList.map((org) => {
                const projectCount = org.projects.length;
                return (
                  <section
                    key={org.id}
                    aria-labelledby={`org-heading-${org.id}`}
                    className="space-y-3.5"
                  >
                    {/* Organization Header */}
                    <div className="flex items-center gap-3 border-b border-border/40 pb-2.5 min-w-0">
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--jobinn-radius-sm)] border border-border bg-surface text-fg-secondary">
                        <Building2 className="h-3.5 w-3.5" />
                      </div>
                      <div className="min-w-0 flex items-center gap-2 flex-wrap">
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
                        <span className="text-border">·</span>
                        <span className="font-mono text-xs text-fg-muted">
                          {org.slug}
                        </span>
                        <span className="text-border">·</span>
                        <span className="font-mono text-xs text-fg-muted">
                          {projectCount} {projectCount === 1 ? 'project' : 'projects'}
                        </span>
                      </div>
                    </div>

                    {/* Project Cards Grid */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                      {org.projects.map((project) => (
                        <button
                          key={project.id}
                          type="button"
                          onClick={() => handleSelectWorkspace(org.id, project.id)}
                          className="group flex min-h-[136px] flex-col justify-between rounded-[var(--jobinn-radius-sm)] border border-border bg-surface p-4 text-left shadow-card transition-all hover:border-border-strong hover:bg-surface-elevated hover:shadow-md focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand"
                          aria-label={`Open project ${project.name}`}
                        >
                          <div className="space-y-2.5">
                            <div className="flex h-8 w-8 items-center justify-center rounded-[var(--jobinn-radius-sm)] border border-border bg-surface-elevated text-fg-muted group-hover:text-fg group-hover:border-border-strong transition-colors">
                              <FolderGit2 className="h-4 w-4" />
                            </div>
                            <div>
                              <h3 className="truncate text-sm font-medium text-fg group-hover:text-fg">
                                {project.name}
                              </h3>
                              <p className="mt-0.5 truncate font-mono text-xs text-fg-muted">
                                {project.slug}
                              </p>
                            </div>
                          </div>

                          <div className="mt-4 flex items-center justify-between border-t border-border/40 pt-2.5 text-xs font-mono text-fg-muted group-hover:text-fg transition-colors">
                            <span>Open console</span>
                            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
                          </div>
                        </button>
                      ))}

                      {/* Quick Add Project Card */}
                      <button
                        type="button"
                        onClick={() => setCreateProjectOrgId(org.id)}
                        className="group flex min-h-[136px] flex-col items-center justify-center gap-2 rounded-[var(--jobinn-radius-sm)] border border-dashed border-border bg-surface/40 p-4 text-xs text-fg-muted transition-all hover:border-border-strong hover:bg-surface-elevated/40 hover:text-fg focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand"
                        aria-label={`Create new project in ${org.name}`}
                      >
                        <div className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-surface text-fg-muted group-hover:border-fg/30 group-hover:text-fg transition-colors">
                          <Plus className="h-4 w-4" />
                        </div>
                        <span className="font-medium">New project</span>
                      </button>
                    </div>
                  </section>
                );
              })}
            </div>
          ) : null}
        </div>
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



