'use client';

import {
  Menu,
  Building2,
  FolderGit2,
  LogOut,
  ChevronDown,
  Check,
  Plus,
  Settings,
  Layers,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { useTenant } from '@/components/providers/tenant-provider';
import { authApi } from '@/lib/api';
import { useRouter } from 'next/navigation';
import { useState, useRef, useEffect } from 'react';
import { CreateProjectModal } from '@/components/modals/create-project-modal';
import { ManageProjectsModal } from '@/components/modals/manage-projects-modal';

interface TopBarProps {
  onMenuClick: () => void;
}

export function TopBar({ onMenuClick }: TopBarProps) {
  const {
    user,
    organizations,
    activeOrg,
    projects,
    activeProject,
    activeProjectId,
    isAllProjects,
    setActiveOrgId,
    setActiveProjectId,
  } = useTenant();
  const router = useRouter();

  const [projDropdownOpen, setProjDropdownOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [createProjectOpen, setCreateProjectOpen] = useState(false);
  const [manageProjectsOpen, setManageProjectsOpen] = useState(false);

  const projDropdownRef = useRef<HTMLDivElement>(null);
  const userDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (projDropdownRef.current && !projDropdownRef.current.contains(event.target as Node)) {
        setProjDropdownOpen(false);
      }
      if (userDropdownRef.current && !userDropdownRef.current.contains(event.target as Node)) {
        setUserDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    try {
      await authApi.logout();
    } catch {
      // ignore logout errors — still leave the session UI
    }
    router.push('/login');
  };

  const displayName = user?.displayName || user?.email?.split('@')[0] || 'User';
  const orgName = activeOrg?.name || 'No organization';
  const projDisplay = isAllProjects || !activeProject ? 'Select project' : activeProject.name;

  return (
    <>
      <header className="sticky top-0 z-30 flex h-topbar items-center gap-3 border-b border-border bg-surface px-4 sm:px-6">
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden shrink-0"
          onClick={onMenuClick}
          aria-label="Open navigation"
        >
          <Menu className="h-5 w-5" />
        </Button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => router.push('/select-workspace')}
            className="hidden sm:flex items-center gap-1.5 rounded-[var(--joborc-radius-sm)] border border-border bg-surface-elevated px-2.5 py-1 text-xs text-fg-secondary hover:border-border-strong hover:bg-surface-elevated transition-colors"
            title="Switch Workspace / Organization"
          >
            <Building2 className="h-3.5 w-3.5 text-fg-muted" />
            <span className="font-semibold text-fg truncate max-w-[130px]">{orgName}</span>
          </button>

          <span className="hidden sm:inline text-fg-muted/40 font-mono text-xs">/</span>

          <div className="relative" ref={projDropdownRef}>
            <button
              type="button"
              onClick={() => setProjDropdownOpen(!projDropdownOpen)}
              className={`flex items-center gap-2 rounded-[var(--joborc-radius-sm)] border bg-surface-elevated px-2.5 py-1 text-xs font-medium text-fg outline-none focus:outline-none focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand ${
                projDropdownOpen
                  ? 'border-brand'
                  : 'border-border hover:border-border-strong'
              }`}
              aria-expanded={projDropdownOpen}
              aria-label="Switch Project"
            >
              {isAllProjects ? (
                <Layers className="h-3.5 w-3.5 text-fg-muted" />
              ) : (
                <FolderGit2 className="h-3.5 w-3.5 text-fg-muted" />
              )}
              <span className="truncate max-w-[140px]">{projDisplay}</span>
              <ChevronDown
                className={`h-3 w-3 text-fg-muted transition-transform duration-150 ${projDropdownOpen ? 'rotate-180' : ''
                  }`}
              />
            </button>

            {projDropdownOpen && (
              <div className="absolute left-0 top-full z-50 mt-2 w-72 rounded-[var(--joborc-radius-sm)] border border-border bg-surface p-2 shadow-lg">
                <div className="border-b border-border px-2 py-1.5 pb-2">
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-fg-muted">
                      Projects in {orgName}
                    </p>
                    <span className="font-mono text-[10px] text-fg-muted">
                      {projects.length} total
                    </span>
                  </div>
                </div>

                {projects.length > 0 ? (
                  <div className="mt-1 max-h-52 space-y-0.5 overflow-y-auto">
                    {projects.map((proj) => {
                      const isSelected = activeProjectId === proj.id;
                      return (
                        <button
                          key={proj.id}
                          type="button"
                          onClick={() => {
                            setActiveProjectId(proj.id);
                            setProjDropdownOpen(false);
                          }}
                          className={`flex w-full items-center justify-between rounded-[var(--joborc-radius-sm)] px-2.5 py-1.5 text-left text-xs transition-colors ${isSelected
                              ? 'bg-brand/10 font-semibold text-brand'
                              : 'text-fg hover:bg-surface-elevated'
                            }`}
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <FolderGit2
                              className={`h-3.5 w-3.5 shrink-0 ${isSelected ? 'text-brand' : 'text-fg-muted'
                                }`}
                            />
                            <div className="min-w-0 truncate">
                              <p className="truncate leading-tight">{proj.name}</p>
                              <p className="truncate font-mono text-[10px] text-fg-muted">
                                {proj.slug}
                              </p>
                            </div>
                          </div>
                          {isSelected ? (
                            <Check className="ml-1 h-3.5 w-3.5 shrink-0 text-brand" />
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="px-2 py-3 text-xs text-fg-muted">No projects yet</p>
                )}

                <div className="mt-2 space-y-1 border-t border-border pt-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setProjDropdownOpen(false);
                      setCreateProjectOpen(true);
                    }}
                    className="flex w-full items-center gap-2 rounded-[var(--joborc-radius-sm)] px-2.5 py-1.5 text-left text-xs font-medium text-fg hover:text-brand transition-colors hover:bg-surface-elevated"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Create new project</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setProjDropdownOpen(false);
                      setManageProjectsOpen(true);
                    }}
                    className="flex w-full items-center gap-2 rounded-[var(--joborc-radius-sm)] px-2.5 py-1.5 text-left text-xs text-fg-secondary transition-colors hover:bg-surface-elevated"
                  >
                    <Settings className="h-3.5 w-3.5 text-fg-muted" />
                    <span>Manage projects</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <ThemeToggle variant="outline" className="border-border" />

          <div className="relative" ref={userDropdownRef}>
            <button
              type="button"
              onClick={() => setUserDropdownOpen(!userDropdownOpen)}
              className="flex items-center gap-2 rounded-[var(--joborc-radius-sm)] border border-border bg-surface-elevated px-2.5 py-1.5 text-left text-xs transition-colors hover:bg-surface-elevated focus:outline-none"
            >
              <div
                className="flex h-7 w-7 items-center justify-center rounded-full bg-fg text-xs font-semibold text-surface"
                aria-label={displayName}
              >
                {displayName.slice(0, 1).toUpperCase()}
              </div>
              <div className="hidden text-left md:block">
                <p className="max-w-[120px] truncate font-medium leading-tight text-fg">
                  {displayName}
                </p>
                <p className="max-w-[120px] truncate text-[11px] leading-tight text-fg-muted">
                  {orgName}
                </p>
              </div>
              <ChevronDown
                className={`h-3.5 w-3.5 text-fg-muted transition-transform duration-150 ${userDropdownOpen ? 'rotate-180' : ''
                  }`}
              />
            </button>

            {userDropdownOpen && (
              <div className="absolute right-0 top-full z-50 mt-2 w-64 rounded-[var(--joborc-radius-sm)] border border-border bg-surface p-2 shadow-lg">
                <div className="border-b border-border px-2 py-1.5 pb-2">
                  <p className="text-xs font-semibold text-fg">{displayName}</p>
                  <p className="truncate text-[11px] text-fg-muted">
                    {user?.email || 'signed in'}
                  </p>
                </div>

                <div className="mt-2">
                  <div className="flex items-center justify-between px-2">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-fg-muted">
                      Organizations
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setUserDropdownOpen(false);
                        router.push('/select-workspace');
                      }}
                      className="text-[10px] font-medium text-fg-secondary hover:text-fg underline"
                    >
                      View all
                    </button>
                  </div>
                  <div className="mt-1 space-y-0.5">
                    {organizations.map((org) => (
                      <button
                        key={org.id}
                        type="button"
                        onClick={() => {
                          setActiveOrgId(org.id);
                          setUserDropdownOpen(false);
                        }}
                        className={`flex w-full items-center justify-between rounded-[var(--joborc-radius-sm)] px-2 py-1.5 text-left text-xs transition-colors ${activeOrg?.id === org.id
                            ? 'bg-brand/10 font-semibold text-brand'
                            : 'text-fg hover:bg-surface-elevated'
                          }`}
                      >
                        <div className="flex items-center gap-2 truncate">
                          <Building2 className="h-3.5 w-3.5 shrink-0 text-fg-muted" />
                          <span className="truncate">{org.name}</span>
                        </div>
                        {activeOrg?.id === org.id ? (
                          <Check className="h-3.5 w-3.5 text-brand" />
                        ) : null}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-2 space-y-0.5 border-t border-border pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setUserDropdownOpen(false);
                      router.push('/select-workspace');
                    }}
                    className="flex w-full items-center gap-2 rounded-[var(--joborc-radius-sm)] px-2 py-1.5 text-left text-xs text-fg-secondary transition-colors hover:bg-surface-elevated"
                  >
                    <Building2 className="h-3.5 w-3.5 text-fg-muted" />
                    <span>Manage workspaces</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 rounded-[var(--joborc-radius-sm)] px-2 py-1.5 text-left text-xs text-danger transition-colors hover:bg-danger/10"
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

      <CreateProjectModal
        isOpen={createProjectOpen}
        onClose={() => setCreateProjectOpen(false)}
      />
      <ManageProjectsModal
        isOpen={manageProjectsOpen}
        onClose={() => setManageProjectsOpen(false)}
      />
    </>
  );
}
