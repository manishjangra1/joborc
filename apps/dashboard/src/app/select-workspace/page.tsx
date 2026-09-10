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
} from 'lucide-react';
import { useTenant } from '@/components/providers/tenant-provider';
import { authApi, orgsApi } from '@/lib/api';
import { pageCopy } from '@/config/copy';
import { Logo } from '@/components/ui/logo';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [createOrgOpen, setCreateOrgOpen] = useState(false);
  const [createProjectOrgId, setCreateProjectOrgId] = useState<string | null>(null);

  const fetchWorkspaces = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const rawOrgs = await orgsApi.list();
      const loadedOrgs: OrgWithProjects[] = await Promise.all(
        rawOrgs.map(async (org) => {
          const projects = await orgsApi.getProjects(org.id);
          return { ...org, projects: projects || [] };
        })
      );
      setOrgsList(loadedOrgs);
    } catch (err: any) {
      setError(err?.userMessage || err?.message || 'Failed to load organizations.');
      setOrgsList([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchWorkspaces();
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
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-surface px-4 sm:px-6">
        <Logo markSize={24} />

        <div className="flex items-center gap-2 sm:gap-3">
          <ThemeToggle variant="outline" size="icon" />

          <div className="hidden items-center gap-2 rounded-[var(--jobinn-radius-sm)] border border-border bg-surface px-2.5 py-1.5 sm:flex">
            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-fg text-[11px] font-semibold text-surface">
              {initials}
            </div>
            <span className="max-w-[140px] truncate text-xs font-medium text-fg">{displayName}</span>
          </div>

          <Button variant="ghost" size="sm" onClick={handleLogout}>
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Sign out</span>
          </Button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6">
        <PageHeader
          title={pageCopy.selectWorkspace.title}
          description={pageCopy.selectWorkspace.description}
          actions={
            <Button variant="primary" size="sm" onClick={() => setCreateOrgOpen(true)}>
              <Plus className="h-3.5 w-3.5" />
              New organization
            </Button>
          }
        />

        {loading ? (
          <div className="space-y-4">
            {[0, 1].map((i) => (
              <Card key={i}>
                <CardContent className="space-y-4 pt-5">
                  <div className="flex items-center gap-3">
                    <Skeleton className="h-10 w-10 rounded-[var(--jobinn-radius-sm)]" />
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-48" />
                      <Skeleton className="h-3 w-28" />
                    </div>
                  </div>
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : null}

        {!loading && error ? (
          <Card>
            <CardContent className="space-y-3 pt-5">
              <p className="text-sm font-medium text-danger">{error}</p>
              <Button variant="outline" size="sm" onClick={fetchWorkspaces}>
                Try again
              </Button>
            </CardContent>
          </Card>
        ) : null}

        {!loading && !error && orgsList.length === 0 ? (
          <EmptyState
            icon={<Building2 className="h-8 w-8" />}
            title="No organizations yet"
            description="Create an organization to isolate billing, members, and projects."
            action={
              <Button variant="primary" size="sm" onClick={() => setCreateOrgOpen(true)}>
                <Plus className="h-3.5 w-3.5" />
                Create organization
              </Button>
            }
          />
        ) : null}

        {!loading && !error && orgsList.length > 0 ? (
          <div className="space-y-4">
            {orgsList.map((org) => (
              <Card key={org.id}>
                <CardHeader className="gap-4 pb-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--jobinn-radius-sm)] border border-accent/20 bg-accent/10 text-accent">
                      <Building2 className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <CardTitle className="truncate">{org.name}</CardTitle>
                        {org.role ? <Badge variant="brand">{org.role}</Badge> : null}
                      </div>
                      <CardDescription>
                        {org.projects.length} project{org.projects.length === 1 ? '' : 's'}
                        <span className="mx-1.5 text-border">·</span>
                        <span className="font-mono text-fg-muted">{org.slug}</span>
                      </CardDescription>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCreateProjectOrgId(org.id)}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      New project
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleSelectWorkspace(org.id, null)}
                    >
                      <Layers className="h-3.5 w-3.5" />
                      All projects
                      <ArrowRight className="h-3 w-3" />
                    </Button>
                  </div>
                </CardHeader>

                <CardContent className="pt-0">
                  {org.projects.length === 0 ? (
                    <EmptyState
                      className="py-10"
                      icon={<FolderGit2 className="h-6 w-6" />}
                      title="No projects"
                      description="Create a project to isolate queues, workers, and API keys."
                      action={
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setCreateProjectOrgId(org.id)}
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Create project
                        </Button>
                      }
                    />
                  ) : (
                    <ul className="divide-y divide-border overflow-hidden rounded-[var(--jobinn-radius-sm)] border border-border">
                      {org.projects.map((project) => (
                        <li key={project.id}>
                          <button
                            type="button"
                            onClick={() => handleSelectWorkspace(org.id, project.id)}
                            className="group flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-fg"
                          >
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--jobinn-radius-sm)] border border-border bg-surface text-fg-secondary transition-colors group-hover:border-accent/40 group-hover:text-accent">
                              <FolderGit2 className="h-4 w-4" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium text-fg">{project.name}</p>
                              <p className="truncate font-mono text-xs text-fg-muted">{project.slug}</p>
                            </div>
                            <span className="hidden text-xs text-fg-muted sm:inline">Open console</span>
                            <ChevronRight className="h-4 w-4 shrink-0 text-fg-muted transition-transform group-hover:translate-x-0.5 group-hover:text-fg" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        ) : null}
      </main>

      <CreateOrganizationModal
        isOpen={createOrgOpen}
        onClose={() => setCreateOrgOpen(false)}
        onSuccess={async (orgId) => {
          await refresh();
          await fetchWorkspaces();
          await handleSelectWorkspace(orgId, null);
        }}
      />

      <CreateProjectModal
        isOpen={Boolean(createProjectOrgId)}
        orgId={createProjectOrgId ?? undefined}
        orgName={createProjectOrg?.name}
        onClose={() => {
          setCreateProjectOrgId(null);
          fetchWorkspaces();
        }}
        onSuccess={async (projectId) => {
          if (!createProjectOrgId) return;
          const orgId = createProjectOrgId;
          setCreateProjectOrgId(null);
          await refresh();
          await fetchWorkspaces();
          await handleSelectWorkspace(orgId, projectId);
        }}
      />
    </div>
  );
}
