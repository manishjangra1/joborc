'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { orgsApi, authApi, ApiError } from '@/lib/api';

export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  role?: string;
  emailVerified?: boolean;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  role?: string;
}

export interface Project {
  id: string;
  name: string;
  slug: string;
  organizationId: string;
}

interface TenantContextValue {
  user: UserProfile | null;
  organizations: Organization[];
  activeOrg: Organization | null;
  projects: Project[];
  activeProject: Project | null;
  activeProjectId: string | null;
  isAllProjects: boolean;
  isLoading: boolean;
  error: string | null;
  setActiveOrgId: (orgId: string, options?: { projectId?: string | null }) => Promise<void>;
  setActiveProjectId: (projectId: string | null) => void;
  createOrganization: (name: string) => Promise<Organization>;
  createProject: (orgId: string, name: string) => Promise<Project>;
  updateProject: (orgId: string, projectId: string, name: string) => Promise<Project>;
  deleteProject: (orgId: string, projectId: string) => Promise<void>;
  refresh: () => Promise<void>;
}

const TenantContext = createContext<TenantContextValue | undefined>(undefined);

/** Only restore an explicitly saved selection — never invent first-in-list defaults. */
function restoreSavedProjectId(projs: Project[], savedProjId: string | null): string | null {
  if (savedProjId && savedProjId !== 'all' && projs.some((p) => p.id === savedProjId)) {
    return savedProjId;
  }
  return null;
}

export function TenantProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [activeOrgId, setActiveOrgIdState] = useState<string | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProjectId, setActiveProjectIdState] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const meRes = await authApi.me();
      const rawUser = ((meRes as { user?: Record<string, unknown> }).user || (meRes as unknown as Record<string, unknown>)) as Record<string, unknown>;
      if (!rawUser?.id && !rawUser?.email) {
        throw new ApiError('Not authenticated', 401);
      }
      setUser({
        id: String(rawUser.id),
        email: String(rawUser.email || ''),
        displayName:
          String(rawUser.name || rawUser.displayName || '').trim() ||
          String(rawUser.email || '').split('@')[0] ||
          'User',
        role: rawUser.role ? String(rawUser.role) : undefined,
        emailVerified: Boolean(
          (rawUser as { emailVerified?: boolean | string }).emailVerified === true ||
            (rawUser as { emailVerified?: boolean | string }).emailVerified === 'true' ||
            (meRes as { emailVerified?: boolean }).emailVerified === true,
        ),
      });

      const orgs = await orgsApi.list();
      setOrganizations(orgs);

      if (orgs.length === 0) {
        setActiveOrgIdState(null);
        setProjects([]);
        setActiveProjectIdState(null);
        return;
      }

      const savedOrgId = typeof window !== 'undefined' ? localStorage.getItem('joborc_active_org') : null;
      const targetOrg = savedOrgId ? orgs.find((o) => o.id === savedOrgId) : undefined;

      if (!targetOrg) {
        setActiveOrgIdState(null);
        setProjects([]);
        setActiveProjectIdState(null);
        if (typeof window !== 'undefined') {
          localStorage.removeItem('joborc_active_org');
          localStorage.removeItem('joborc_active_project');
        }
        return;
      }

      setActiveOrgIdState(targetOrg.id);

      const projs = await orgsApi.getProjects(targetOrg.id);
      setProjects(projs);

      const savedProjId =
        typeof window !== 'undefined' ? localStorage.getItem('joborc_active_project') : null;
      const nextProjectId = restoreSavedProjectId(projs, savedProjId);
      setActiveProjectIdState(nextProjectId);
      if (typeof window !== 'undefined') {
        if (nextProjectId) localStorage.setItem('joborc_active_project', nextProjectId);
        else localStorage.removeItem('joborc_active_project');
      }
    } catch (err) {
      const message = err instanceof ApiError ? err.userMessage : 'Failed to load workspace';
      setError(message);
      setUser(null);
      setOrganizations([]);
      setProjects([]);
      setActiveOrgIdState(null);
      setActiveProjectIdState(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const setActiveOrgId = useCallback(async (orgId: string, options?: { projectId?: string | null }) => {
    setActiveOrgIdState(orgId);
    if (typeof window !== 'undefined') {
      localStorage.setItem('joborc_active_org', orgId);
    }
    const projs = await orgsApi.getProjects(orgId);
    setProjects(projs);

    let nextProjectId: string | null = null;
    if (options && 'projectId' in options) {
      const requested = options.projectId ?? null;
      if (requested && requested !== 'all' && projs.some((p) => p.id === requested)) {
        nextProjectId = requested;
      }
    } else {
      const savedProjId =
        typeof window !== 'undefined' ? localStorage.getItem('joborc_active_project') : null;
      nextProjectId = restoreSavedProjectId(projs, savedProjId);
    }

    setActiveProjectIdState(nextProjectId);
    if (typeof window !== 'undefined') {
      if (nextProjectId) localStorage.setItem('joborc_active_project', nextProjectId);
      else localStorage.removeItem('joborc_active_project');
    }
  }, []);

  const setActiveProjectId = useCallback((projectId: string | null) => {
    const next = !projectId || projectId === 'all' ? null : projectId;
    setActiveProjectIdState(next);
    if (typeof window !== 'undefined') {
      if (next) localStorage.setItem('joborc_active_project', next);
      else localStorage.removeItem('joborc_active_project');
    }
  }, []);

  const createOrganization = useCallback(
    async (name: string): Promise<Organization> => {
      const newOrg = await orgsApi.create({ name });
      await loadData();
      if (newOrg?.id) {
        await setActiveOrgId(newOrg.id, { projectId: null });
      }
      return newOrg;
    },
    [loadData, setActiveOrgId],
  );

  const createProject = useCallback(async (orgId: string, name: string): Promise<Project> => {
    const newProj = await orgsApi.createProject(orgId, { name });
    const updatedProjects = await orgsApi.getProjects(orgId);
    setProjects(updatedProjects);
    if (newProj?.id) {
      setActiveProjectIdState(newProj.id);
      if (typeof window !== 'undefined') {
        localStorage.setItem('joborc_active_project', newProj.id);
      }
    }
    return newProj;
  }, []);

  const updateProject = useCallback(async (orgId: string, projectId: string, name: string): Promise<Project> => {
    const updated = await orgsApi.updateProject(orgId, projectId, { name });
    setProjects(await orgsApi.getProjects(orgId));
    return updated;
  }, []);

  const deleteProject = useCallback(
    async (orgId: string, projectId: string): Promise<void> => {
      await orgsApi.deleteProject(orgId, projectId);
      const updatedProjects = await orgsApi.getProjects(orgId);
      setProjects(updatedProjects);
      if (activeProjectId === projectId) {
        setActiveProjectIdState(null);
        if (typeof window !== 'undefined') {
          localStorage.removeItem('joborc_active_project');
        }
      }
    },
    [activeProjectId],
  );

  const activeOrg = activeOrgId
    ? organizations.find((o) => o.id === activeOrgId) ?? null
    : null;
  const activeProject = activeProjectId
    ? projects.find((p) => p.id === activeProjectId) || null
    : null;

  return (
    <TenantContext.Provider
      value={{
        user,
        organizations,
        activeOrg,
        projects,
        activeProject,
        activeProjectId,
        isAllProjects: Boolean(activeOrgId) && !activeProjectId,
        isLoading,
        error,
        setActiveOrgId,
        setActiveProjectId,
        createOrganization,
        createProject,
        updateProject,
        deleteProject,
        refresh: loadData,
      }}
    >
      {children}
    </TenantContext.Provider>
  );
}

export function useTenant() {
  const ctx = useContext(TenantContext);
  if (!ctx) throw new Error('useTenant must be used within TenantProvider');
  return ctx;
}
