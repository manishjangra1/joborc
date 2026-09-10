/**
 * Type-safe API Client communicating via BFF proxy (/api/proxy)
 * Automatically propagates tenant context (orgId, projectId) and session cookies.
 */

export interface ProblemDetails {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  invalidParams?: Array<{ name: string; reason: string }>;
  [key: string]: unknown;
}

export class ApiError extends Error {
  public problem?: ProblemDetails;

  constructor(
    message: string,
    public status: number,
    public body?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
    if (body && typeof body === 'object') {
      this.problem = body as ProblemDetails;
    }
  }

  get userMessage(): string {
    return this.problem?.detail || this.problem?.title || this.message || 'An unexpected error occurred';
  }
}

export interface ApiFetchOptions extends RequestInit {
  orgId?: string;
  projectId?: string;
}

/** Normalize backend list envelopes ({ data }, { items }, { workers }) or raw arrays. */
export function asList<T = any>(res: unknown): T[] {
  if (Array.isArray(res)) return res as T[];
  if (res && typeof res === 'object') {
    const o = res as Record<string, unknown>;
    if (Array.isArray(o.data)) return o.data as T[];
    if (Array.isArray(o.items)) return o.items as T[];
    if (Array.isArray(o.workers)) return o.workers as T[];
  }
  return [];
}

export async function apiFetch<T>(
  path: string,
  options?: ApiFetchOptions,
): Promise<T> {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = normalizedPath.startsWith('/api/') ? normalizedPath : `/api/proxy${normalizedPath}`;

  const headers = new Headers(options?.headers);
  if (!headers.has('Content-Type') && options?.method !== 'GET' && options?.method !== 'HEAD') {
    headers.set('Content-Type', 'application/json');
  }

  if (options?.orgId) {
    headers.set('x-organization-id', options.orgId);
  }
  if (options?.projectId) {
    headers.set('x-project-id', options.projectId);
  }

  const res = await fetch(url, {
    ...options,
    headers,
    cache: options?.cache ?? 'no-store',
  });

  if (!res.ok) {
    let body: unknown;
    try {
      body = await res.json();
    } catch {
      body = undefined;
    }
    const message = (body as any)?.detail || (body as any)?.message || `Request failed with status ${res.status}`;
    throw new ApiError(message, res.status, body);
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

function requireTenant(tenant?: { orgId: string; projectId: string }): { orgId: string; projectId: string } {
  if (!tenant?.orgId || !tenant?.projectId) {
    throw new ApiError('Organization and project context are required for this request', 400);
  }
  return tenant;
}

// ---------------------------------------------------------------------------
// Typed Endpoints
// ---------------------------------------------------------------------------

export const authApi = {
  login: (data: { email: string; password: string }) =>
    apiFetch<{ sessionToken: string; user: any }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  signup: (data: { email: string; password: string; name?: string; orgName?: string; orgSlug?: string }) =>
    apiFetch<{ sessionToken: string; user: any }>('/auth/signup', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  magicLink: (email: string) =>
    apiFetch<{ message: string }>('/auth/magic-link', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),
  me: () =>
    apiFetch<{ id: string; email: string; name?: string; role?: string; user?: any }>('/auth/me'),
  logout: () => apiFetch<void>('/auth/logout', { method: 'POST' }),
};

export const orgsApi = {
  list: () => apiFetch<Array<{ id: string; name: string; slug: string; role?: string }>>('/organizations'),
  create: (data: { name: string; slug?: string }) =>
    apiFetch<any>('/organizations', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  getProjects: (orgId: string) =>
    apiFetch<Array<{ id: string; name: string; slug: string; organizationId: string }>>(
      `/organizations/${orgId}/projects`,
      { orgId }
    ),
  createProject: (orgId: string, data: { name: string; slug?: string }) =>
    apiFetch<{ id: string; name: string; slug: string; organizationId: string }>(
      `/organizations/${orgId}/projects`,
      {
        method: 'POST',
        body: JSON.stringify(data),
        orgId,
      }
    ),
  deleteProject: (orgId: string, projectId: string) =>
    apiFetch<void>(`/organizations/${orgId}/projects/${projectId}`, {
      method: 'DELETE',
      orgId,
    }),
  updateProject: (orgId: string, projectId: string, data: { name: string; slug?: string }) =>
    apiFetch<{ id: string; name: string; slug: string; organizationId: string }>(
      `/organizations/${orgId}/projects/${projectId}`,
      {
        method: 'PATCH',
        body: JSON.stringify(data),
        orgId,
      }
    ),
};

export const projectsApi = {
  list: (orgId: string) => orgsApi.getProjects(orgId),
  create: (orgId: string, data: { name: string; slug?: string }) => orgsApi.createProject(orgId, data),
  get: (orgId: string, projectId: string) =>
    apiFetch<{ id: string; name: string; slug: string; organizationId: string }>(
      `/organizations/${orgId}/projects/${projectId}`,
      { orgId, projectId }
    ),
  update: (orgId: string, projectId: string, data: { name: string; slug?: string }) =>
    orgsApi.updateProject(orgId, projectId, data),
  delete: (orgId: string, projectId: string) =>
    orgsApi.deleteProject(orgId, projectId),
};

export const jobsApi = {
  list: async (params: {
    orgId: string;
    projectId: string;
    status?: string;
    queue?: string;
    limit?: number;
    offset?: number;
  }) => {
    const q = new URLSearchParams();
    if (params.status) q.set('status', params.status);
    if (params.queue) q.set('queue', params.queue);
    if (params.limit) q.set('limit', String(params.limit));
    if (params.offset) q.set('offset', String(params.offset));
    const qs = q.toString() ? `?${q.toString()}` : '';
    const res = await apiFetch<any>(
      `/organizations/${params.orgId}/projects/${params.projectId}/jobs${qs}`,
      { orgId: params.orgId, projectId: params.projectId }
    );
    const data = asList(res);
    return { data, items: data, nextCursor: res?.nextCursor ?? null, total: data.length };
  },
  get: (jobId: string, tenant?: { orgId: string; projectId: string }) => {
    const t = requireTenant(tenant);
    return apiFetch<any>(`/organizations/${t.orgId}/projects/${t.projectId}/jobs/${jobId}`, t);
  },
  cancel: (jobId: string, tenant?: { orgId: string; projectId: string }) => {
    const t = requireTenant(tenant);
    return apiFetch<void>(`/organizations/${t.orgId}/projects/${t.projectId}/jobs/${jobId}/cancel`, {
      method: 'POST',
      ...t,
    });
  },
  /** Backend action is replay (not retry). */
  replay: (jobId: string, tenant?: { orgId: string; projectId: string }) => {
    const t = requireTenant(tenant);
    return apiFetch<any>(`/organizations/${t.orgId}/projects/${t.projectId}/jobs/${jobId}/replay`, {
      method: 'POST',
      ...t,
    });
  },
  /** @deprecated Use replay() */
  retry: (jobId: string, tenant?: { orgId: string; projectId: string }) =>
    jobsApi.replay(jobId, tenant),
};

export const queuesApi = {
  list: async (params: { orgId: string; projectId: string }) => {
    const res = await apiFetch<any>(
      `/organizations/${params.orgId}/projects/${params.projectId}/queues`,
      {
        orgId: params.orgId,
        projectId: params.projectId,
      }
    );
    return asList(res);
  },
  pause: (queueName: string, tenant: { orgId: string; projectId: string }) =>
    apiFetch<void>(
      `/organizations/${tenant.orgId}/projects/${tenant.projectId}/queues/${encodeURIComponent(queueName)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ isPaused: true }),
        ...tenant,
      }
    ),
  resume: (queueName: string, tenant: { orgId: string; projectId: string }) =>
    apiFetch<void>(
      `/organizations/${tenant.orgId}/projects/${tenant.projectId}/queues/${encodeURIComponent(queueName)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ isPaused: false }),
        ...tenant,
      }
    ),
};

export const workersApi = {
  list: async (params: { orgId: string; projectId: string }) => {
    const res = await apiFetch<any>(
      `/organizations/${params.orgId}/projects/${params.projectId}/workers`,
      {
        orgId: params.orgId,
        projectId: params.projectId,
      }
    );
    return asList(res);
  },
};

export const schedulesApi = {
  list: async (params: { orgId: string; projectId: string }) => {
    const res = await apiFetch<any>(
      `/organizations/${params.orgId}/projects/${params.projectId}/schedules`,
      {
        orgId: params.orgId,
        projectId: params.projectId,
      }
    );
    return asList(res);
  },
  create: (params: { orgId: string; projectId: string; data: any }) =>
    apiFetch<any>(`/organizations/${params.orgId}/projects/${params.projectId}/schedules`, {
      method: 'POST',
      body: JSON.stringify(params.data),
      orgId: params.orgId,
      projectId: params.projectId,
    }),
  toggle: (scheduleId: string, enabled: boolean, tenant: { orgId: string; projectId: string }) => {
    const action = enabled ? 'resume' : 'pause';
    return apiFetch<any>(
      `/organizations/${tenant.orgId}/projects/${tenant.projectId}/schedules/${scheduleId}/${action}`,
      {
        method: 'POST',
        ...tenant,
      }
    );
  },
};

export const metricsApi = {
  getOverview: (params: { orgId: string; projectId: string }) =>
    apiFetch<any>(`/organizations/${params.orgId}/projects/${params.projectId}/metrics/usage`, {
      orgId: params.orgId,
      projectId: params.projectId,
    }),
};

export const apiKeysApi = {
  list: async (params: { orgId: string; projectId: string }) => {
    const res = await apiFetch<any>(
      `/organizations/${params.orgId}/projects/${params.projectId}/api-keys`,
      {
        orgId: params.orgId,
        projectId: params.projectId,
      }
    );
    return asList(res);
  },
  create: (params: { orgId: string; projectId: string; data: { name: string; scopes?: string[] } }) =>
    apiFetch<{ meta: any; plaintextKey: string }>(
      `/organizations/${params.orgId}/projects/${params.projectId}/api-keys`,
      {
        method: 'POST',
        body: JSON.stringify(params.data),
        orgId: params.orgId,
        projectId: params.projectId,
      }
    ),
  revoke: (keyId: string, tenant: { orgId: string; projectId: string }) =>
    apiFetch<void>(`/organizations/${tenant.orgId}/projects/${tenant.projectId}/api-keys/${keyId}`, {
      method: 'DELETE',
      ...tenant,
    }),
};

export const billingApi = {
  getSubscription: (orgId: string) =>
    apiFetch<any>(`/organizations/${orgId}/billing/subscription`, { orgId }),
};
