'use client';

import {
  Menu,
  Search,
  Building2,
  FolderGit2,
  LogOut,
  ChevronDown,
  Check,
  Plus,
  Settings,
  Layers,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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

  // Dropdown states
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
      // ignore
    }
    router.push('/login');
  };

  const displayName = user?.displayName || user?.email?.split('@')[0] || 'User';
  const orgName = activeOrg?.name || 'No organization';
  const projDisplay = isAllProjects || !activeProject ? 'All Projects' : activeProject.name;

  return (
    <>
      <header className="sticky top-0 z-30 flex h-topbar items-center gap-3 border-b border-border bg-surface/95 px-4 backdrop-blur sm:px-6">
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden shrink-0"
          onClick={onMenuClick}
          aria-label="Open navigation"
        >
          <Menu className="h-5 w-5" />
        </Button>

        {/* Organization / Project Selector Bar */}
        <div className="flex items-center gap-2">
          {/* Organization badge with switch link */}
          <button
            type="button"
            onClick={() => router.push('/select-workspace')}
            className="hidden sm:flex items-center gap-1.5 rounded-lg border border-border/70 bg-surface-elevated/40 px-2.5 py-1 text-xs text-fg-secondary hover:bg-surface-elevated hover:border-accent/40 transition-colors"
            title="Switch Workspace / Organization"
          >
            <Building2 className="h-3.5 w-3.5 text-accent" />
            <span className="font-semibold text-fg truncate max-w-[130px]">{orgName}</span>
          </button>

          <span className="hidden sm:inline text-fg-muted/40 font-mono text-xs">/</span>

          {/* Project Switcher Dropdown */}
          <div className="relative" ref={projDropdownRef}>
            <button
              type="button"
              onClick={() => setProjDropdownOpen(!projDropdownOpen)}
              className="flex items-center gap-2 rounded-lg border border-border/80 bg-surface-elevated/60 px-2.5 py-1 text-xs font-medium text-fg transition-all hover:bg-surface-elevated hover:border-accent/40 focus:outline-none focus:ring-1 focus:ring-accent"
              aria-label="Switch Project"
            >
              {isAllProjects ? (
                <Layers className="h-3.5 w-3.5 text-accent" />
              ) : (
                <FolderGit2 className="h-3.5 w-3.5 text-accent" />
              )}
              <span className="truncate max-w-[140px]">{projDisplay}</span>
              {projects.length > 0 && isAllProjects && (
                <span className="rounded-full bg-accent/15 px-1.5 py-0.2 text-[10px] font-semibold text-accent leading-none">
                  {projects.length}
                </span>
              )}
              <ChevronDown className={`h-3 w-3 text-fg-muted transition-transform duration-150 ${projDropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {projDropdownOpen && (
              <div className="absolute left-0 top-full mt-2 w-72 rounded-xl border border-border bg-surface p-2 shadow-2xl animate-in fade-in zoom-in-95 z-50">
                <div className="px-2 py-1.5 border-b border-border/40 pb-2">
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-fg-muted">
                      Projects in {orgName}
                    </p>
                    <span className="text-[10px] text-fg-muted font-mono">{projects.length} total</span>
                  </div>
                </div>

                {/* Option 1: All Projects (Default) */}
                <div className="mt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveProjectId(null);
                      setProjDropdownOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                      isAllProjects
                        ? 'bg-accent/10 font-semibold text-accent'
                        : 'hover:bg-surface-elevated text-fg'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Layers className={`h-3.5 w-3.5 ${isAllProjects ? 'text-accent' : 'text-fg-muted'}`} />
                      <div>
                        <p className="leading-tight">All Projects</p>
                        <p className="text-[10px] text-fg-muted font-normal">Aggregate view across org</p>
                      </div>
                    </div>
                    {isAllProjects && <Check className="h-4 w-4 text-accent" />}
                  </button>
                </div>

                {/* Project List */}
                {projects.length > 0 && (
                  <div className="mt-1 border-t border-border/40 pt-1 space-y-0.5 max-h-52 overflow-y-auto">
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
                          className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors ${
                            isSelected
                              ? 'bg-accent/10 font-semibold text-accent'
                              : 'hover:bg-surface-elevated text-fg'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <FolderGit2 className={`h-3.5 w-3.5 shrink-0 ${isSelected ? 'text-accent' : 'text-fg-muted'}`} />
                            <div className="min-w-0 truncate">
                              <p className="truncate leading-tight">{proj.name}</p>
                              <p className="text-[10px] text-fg-muted font-mono truncate">{proj.slug}</p>
                            </div>
                          </div>
                          {isSelected && <Check className="h-3.5 w-3.5 text-accent shrink-0 ml-1" />}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Project Management Actions */}
                <div className="mt-2 border-t border-border/40 pt-1.5 space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      setProjDropdownOpen(false);
                      setCreateProjectOpen(true);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-accent hover:bg-accent/10 transition-colors font-medium"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Create New Project</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setProjDropdownOpen(false);
                      setManageProjectsOpen(true);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-fg-secondary hover:bg-surface-elevated transition-colors"
                  >
                    <Settings className="h-3.5 w-3.5 text-fg-muted" />
                    <span>Manage Projects</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Global Search */}
        <div className="relative hidden max-w-md flex-1 md:block ml-4">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-muted" />
          <Input
            placeholder={`Search jobs, queues in ${isAllProjects ? 'all projects' : projDisplay}…`}
            className="pl-9 text-xs"
            aria-label="Search"
          />
        </div>

        {/* Right side controls */}
        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <ThemeToggle variant="outline" className="border-border" />

          {/* User & Org Switcher Dropdown */}
          <div className="relative" ref={userDropdownRef}>
            <button
              type="button"
              onClick={() => setUserDropdownOpen(!userDropdownOpen)}
              className="flex items-center gap-2 rounded-lg border border-border/70 bg-bg/50 px-2.5 py-1.5 text-left text-xs transition-colors hover:bg-surface-elevated focus:outline-none"
            >
              <div
                className="flex h-7 w-7 items-center justify-center rounded-full bg-fg text-xs font-semibold text-surface"
                aria-label={displayName}
              >
                {displayName.slice(0, 1).toUpperCase()}
              </div>
              <div className="hidden text-left md:block">
                <p className="font-medium text-fg leading-tight truncate max-w-[120px]">{displayName}</p>
                <p className="text-[11px] text-fg-muted leading-tight truncate max-w-[120px]">{orgName}</p>
              </div>
              <ChevronDown className={`h-3.5 w-3.5 text-fg-muted transition-transform duration-150 ${userDropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {userDropdownOpen && (
              <div className="absolute right-0 top-full mt-2 w-64 rounded-xl border border-border bg-surface p-2 shadow-xl animate-in fade-in zoom-in-95 z-50">
                <div className="px-2 py-1.5 border-b border-border/50 pb-2">
                  <p className="text-xs font-semibold text-fg">{displayName}</p>
                  <p className="text-[11px] text-fg-muted truncate">{user?.email || 'signed in'}</p>
                </div>

                {/* Organization Switcher */}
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
                      className="text-[10px] text-accent font-medium hover:underline"
                    >
                      View All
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
                        className={`flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-xs transition-colors ${
                          activeOrg?.id === org.id
                            ? 'bg-accent/10 font-semibold text-accent'
                            : 'hover:bg-surface-elevated text-fg'
                        }`}
                      >
                        <div className="flex items-center gap-2 truncate">
                          <Building2 className="h-3.5 w-3.5 shrink-0 text-fg-muted" />
                          <span className="truncate">{org.name}</span>
                        </div>
                        {activeOrg?.id === org.id && <Check className="h-3.5 w-3.5 text-accent" />}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Sign Out Button */}
                <div className="mt-2 border-t border-border/50 pt-1 space-y-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setUserDropdownOpen(false);
                      router.push('/select-workspace');
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs text-fg-secondary hover:bg-surface-elevated transition-colors"
                  >
                    <Building2 className="h-3.5 w-3.5 text-fg-muted" />
                    <span>Manage Workspaces</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs text-danger hover:bg-danger/10 transition-colors"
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

      {/* Project Modals */}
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

