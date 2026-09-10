import type { SettingsHubVM } from './view-models/settingsVM.js';
import { apiClient } from '../../shared/lib/api-client.js';
import { getSession } from '../../shared/lib/session.js';

export async function fetchSettings(orgId: string): Promise<SettingsHubVM> {
  const session = getSession();
  try {
    const org = await apiClient<{ id: string; name: string; slug: string; createdAt: string }>(
      `/v1/organizations/${orgId}`
    );
    const projects = await apiClient<{ items: Array<{ id: string; name: string; slug: string; isDefault: boolean }> }>(
      `/v1/organizations/${orgId}/projects`
    );
    return {
      org: {
        id: org.id,
        name: org.name,
        slug: org.slug,
        role: session.organization.role,
        createdAt: org.createdAt,
      },
      projects: projects.items || [],
      isLoading: false,
    };
  } catch {
    // Fallback using session context
    return {
      org: {
        id: session.organization.id,
        name: session.organization.name,
        slug: session.organization.slug,
        role: session.organization.role,
        createdAt: new Date().toISOString(),
      },
      projects: session.availableProjects.map((p, idx) => ({
        id: p.id,
        name: p.name,
        slug: p.slug,
        isDefault: idx === 0,
      })),
      isLoading: false,
    };
  }
}
