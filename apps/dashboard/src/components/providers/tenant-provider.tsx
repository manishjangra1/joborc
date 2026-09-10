'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { orgsApi, authApi } from '@/lib/api';

export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  role?: string;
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
  setActiveOrgId: (orgId: string, options?: { projectId?: string | null }) => Promise<void>;
  setActiveProjectId: (projectId: string | null) => void;
  createOrganization: (name: string) => Promise<Organization>;
  createProject: (orgId: string, name: string) => Promise<Project>;
  updateProject: (orgId: string, projectId: string, name: string) => Promise<Project>;
  deleteProject: (orgId: string, projectId: string) => Promise<void>;
  refresh: () => Promise<void>;
}

const TenantContext = createContext<TenantContextValue | undefined>(undefined);

export function TenantProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [activeOrgId, setActiveOrgIdState] = useState<string | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProjectId, setActiveProjectIdState] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const loadData = useCallback(async () => {
    try {
      setIsLoading(true);

      // 1. Fetch user profile
      const meRes: any = await authApi.me().catch(() => null);
      const rawUser = meRes?.user || meRes;
      if (rawUser && (rawUser.email || rawUser.id)) {
        setUser({
          id: rawUser.id,
          email: rawUser.email || 'user@jobinn.io',
          displayName: rawUser.name || rawUser.displayName || rawUser.email?.split('@')[0] || 'User',
          role: rawUser.role || 'owner',
        });
      }

      // 2. Fetch user's organizations
      const orgs = await orgsApi.list().catch(() => []);
      setOrganizations(orgs);

      if (orgs && orgs.length > 0) {
        const savedOrgId = typeof window !== 'undefined' ? localStorage.getItem('jobinn_active_org') : null;
        const targetOrg = orgs.find((o) => o.id === savedOrgId) || orgs[0];
        setActiveOrgIdState(targetOrg.id);

        // 3. Fetch projects for active org
        const projs = await orgsApi.getProjects(targetOrg.id).catch(() => []);
        setProjects(projs || []);

        // Default to 'All Projects' (null) unless user specifically chose a project ID
        const savedProjId = typeof window !== 'undefined' ? localStorage.getItem('jobinn_active_project') : null;
        if (savedProjId && savedProjId !== 'all' && projs.some((p) => p.id === savedProjId)) {
          setActiveProjectIdState(savedProjId);
        } else {
          setActiveProjectIdState(null); // 'All Projects'
        }
      } else {
        setActiveOrgIdState(null);
        setProjects([]);
        setActiveProjectIdState(null);
      }
    } catch (err) {
      console.warn('[TenantProvider] Error initializing tenant context:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const setActiveOrgId = useCallback(async (orgId: string, options?: { projectId?: string | null }) => {
    setActiveOrgIdState(orgId);
    if (typeof window !== 'undefined') {
      localStorage.setItem('jobinn_active_org', orgId);
    }
    try {
      const projs = await orgsApi.getProjects(orgId).catch(() => []);
      setProjects(projs || []);

      if (options && 'projectId' in options) {
        const nextProjectId = options.projectId ?? null;
        if (!nextProjectId || nextProjectId === 'all') {
          setActiveProjectIdState(null);
          if (typeof window !== 'undefined') {
            localStorage.setItem('jobinn_active_project', 'all');
          }
        } else if (projs.some((p) => p.id === nextProjectId)) {
          setActiveProjectIdState(nextProjectId);
          if (typeof window !== 'undefined') {
            localStorage.setItem('jobinn_active_project', nextProjectId);
          }
        } else {
          setActiveProjectIdState(null);
          if (typeof window !== 'undefined') {
            localStorage.setItem('jobinn_active_project', 'all');
          }
        }
      } else {
        // When switching organization without an explicit project, default to All Projects
        setActiveProjectIdState(null);
        if (typeof window !== 'undefined') {
          localStorage.setItem('jobinn_active_project', 'all');
        }
      }
    } catch (err) {
      console.warn('[TenantProvider] Error switching organization:', err);
    }
  }, []);

  const setActiveProjectId = useCallback((projectId: string | null) => {
    if (!projectId || projectId === 'all') {
      setActiveProjectIdState(null);
      if (typeof window !== 'undefined') {
        localStorage.setItem('jobinn_active_project', 'all');
      }
    } else {
      setActiveProjectIdState(projectId);
      if (typeof window !== 'undefined') {
        localStorage.setItem('jobinn_active_project', projectId);
      }
    }
  }, []);

  const createOrganization = useCallback(async (name: string): Promise<Organization> => {
    const newOrg = await orgsApi.create({ name });
    await loadData();
    return newOrg;
  }, [loadData]);

  const createProject = useCallback(async (orgId: string, name: string): Promise<Project> => {
    const newProj = await orgsApi.createProject(orgId, { name });
    const updatedProjects = await orgsApi.getProjects(orgId).catch(() => []);
    setProjects(updatedProjects);
    // Switch to newly created project
    if (newProj?.id) {
      setActiveProjectIdState(newProj.id);
      if (typeof window !== 'undefined') {
        localStorage.setItem('jobinn_active_project', newProj.id);
      }
    }
    return newProj;
  }, []);

  const updateProject = useCallback(async (orgId: string, projectId: string, name: string): Promise<Project> => {
    const updated = await orgsApi.updateProject(orgId, projectId, { name });
    const updatedProjects = await orgsApi.getProjects(orgId).catch(() => []);
    setProjects(updatedProjects);
    return updated;
  }, []);

  const deleteProject = useCallback(async (orgId: string, projectId: string): Promise<void> => {
    await orgsApi.deleteProject(orgId, projectId);
    const updatedProjects = await orgsApi.getProjects(orgId).catch(() => []);
    setProjects(updatedProjects);
    if (activeProjectId === projectId) {
      setActiveProjectIdState(null);
      if (typeof window !== 'undefined') {
        localStorage.setItem('jobinn_active_project', 'all');
      }
    }
  }, [activeProjectId]);

  const activeOrg = organizations.find((o) => o.id === activeOrgId) || (organizations.length > 0 ? organizations[0] : null);
  const activeProject = activeProjectId ? projects.find((p) => p.id === activeProjectId) || null : null;
  const isAllProjects = activeProjectId === null;

  return (
    <TenantContext.Provider
      value={{
        user,
        organizations,
        activeOrg,
        projects,
        activeProject,
        activeProjectId,
        isAllProjects,
        isLoading,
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
  const context = useContext(TenantContext);
  if (!context) {
    throw new Error('useTenant must be used within a TenantProvider');
  }
  return context;
}
