/**
 * Type-safe API client via BFF proxy (/api/proxy).
 * Propagates tenant context and session cookies. No mock/fallback data.
 */
import { mapAuditEvents } from './audit-events';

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
    return this.problem?.detail || this.problem?.title || this.message || 'Request failed';
  }
}

export interface ApiFetchOptions extends RequestInit {
  orgId?: string;
  projectId?: string;
}

export function asList<T = unknown>(res: unknown): T[] {
  if (Array.isArray(res)) return res as T[];
  if (res && typeof res === 'object') {
    const o = res as Record<string, unknown>;
    for (const key of [
      'data',
      'items',
      'workers',
      'endpoints',
      'invoices',
      'exports',
      'jobs',
      'queues',
      'schedules',
      'members',
      'invitations',
      'sessions',
      'deliveries',
      'runs',
      'roles',
    ]) {
      if (Array.isArray(o[key])) return o[key] as T[];
    }
  }
  return [];
}

export async function apiFetch<T>(path: string, options?: ApiFetchOptions): Promise<T> {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = normalizedPath.startsWith('/api/') ? normalizedPath : `/api/proxy${normalizedPath}`;

  const headers = new Headers(options?.headers);
  if (!headers.has('Content-Type') && options?.method !== 'GET' && options?.method !== 'HEAD' && options?.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (options?.orgId) headers.set('x-organization-id', options.orgId);
  if (options?.projectId) headers.set('x-project-id', options.projectId);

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
    const message =
      (body as { detail?: string; message?: string })?.detail ||
      (body as { message?: string })?.message ||
      `Request failed with status ${res.status}`;
    throw new ApiError(message, res.status, body);
  }

  if (res.status === 204) return undefined as T;
  const text = await res.text();
  if (!text) return undefined as T;
  return JSON.parse(text) as T;
}

function requireTenant(tenant?: { orgId: string; projectId: string }): { orgId: string; projectId: string } {
  if (!tenant?.orgId || !tenant?.projectId) {
    throw new ApiError('Organization and project context are required', 400);
  }
  return tenant;
}

function projectPath(orgId: string, projectId: string, suffix: string) {
  return `/organizations/${orgId}/projects/${projectId}${suffix}`;
}

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

export const authApi = {
  login: (data: { email: string; password: string }) =>
    apiFetch<{
      sessionToken?: string;
      user?: unknown;
      requiresTotp?: boolean;
      pendingToken?: string;
    }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  signup: (data: {
    email: string;
    password: string;
    name?: string;
    orgName?: string;
    orgSlug?: string;
  }) =>
    apiFetch<{ sessionToken: string; user: unknown }>('/auth/signup', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  magicLink: (email: string) =>
    apiFetch<{ success?: boolean; message?: string }>('/auth/magic-link', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),
  redeemMagicLink: (token: string) =>
    apiFetch<{
      sessionToken?: string;
      requiresTotp?: boolean;
      pendingToken?: string;
    }>('/auth/magic-link/redeem', {
      method: 'POST',
      body: JSON.stringify({ token }),
    }),
  me: () =>
    apiFetch<{
      id: string;
      email: string;
      name?: string;
      emailVerified?: boolean;
      totpEnabled?: boolean;
      user?: unknown;
    }>('/auth/me'),
  logout: () => apiFetch<void>('/auth/logout', { method: 'POST' }),
  listSessions: async () => {
    const res = await apiFetch<unknown>('/auth/sessions');
    return asList(res);
  },
  revokeSession: (sessionId: string) =>
    apiFetch<void>(`/auth/sessions/${sessionId}/revoke`, { method: 'POST' }),
  revokeAllSessions: () =>
    apiFetch<{ revoked: number }>('/auth/sessions/revoke-all', { method: 'POST' }),
  changePassword: (data: { currentPassword: string; newPassword: string }) =>
    apiFetch<void>('/auth/password/change', {
      method: 'POST',
      body: JSON.stringify({
        current_password: data.currentPassword,
        new_password: data.newPassword,
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
      }),
    }),
  verifyEmail: (token: string) =>
    apiFetch<{ success: boolean; email: string }>('/auth/verify-email', {
      method: 'POST',
      body: JSON.stringify({ token }),
    }),
  resendEmailVerification: () =>
    apiFetch<{ success: boolean; sent: boolean }>('/auth/verify-email/resend', {
      method: 'POST',
    }),
  forgotPassword: (email: string) =>
    apiFetch<{ success: boolean }>('/auth/password/forgot', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),
  resetPassword: (data: { token: string; newPassword: string }) =>
    apiFetch<{ success: boolean }>('/auth/password/reset', {
      method: 'POST',
      body: JSON.stringify({
        token: data.token,
        newPassword: data.newPassword,
        new_password: data.newPassword,
      }),
    }),
  beginTotpEnroll: () =>
    apiFetch<{ secret: string; otpauthUrl: string }>('/auth/totp/enroll', {
      method: 'POST',
    }),
  confirmTotpEnroll: (code: string) =>
    apiFetch<{ enabled: boolean; recoveryCodes: string[] }>('/auth/totp/confirm', {
      method: 'POST',
      body: JSON.stringify({ code }),
    }),
  disableTotp: (code: string) =>
    apiFetch<void>('/auth/totp/disable', {
      method: 'POST',
      body: JSON.stringify({ code }),
    }),
  verifyTotpLogin: (pendingToken: string, code: string) =>
    apiFetch<{ sessionToken?: string; user?: unknown }>('/auth/totp/verify-login', {
      method: 'POST',
      body: JSON.stringify({ pendingToken, code }),
    }),
};

// ---------------------------------------------------------------------------
// Orgs / projects / members / invitations
// ---------------------------------------------------------------------------

export const orgsApi = {
  list: () => apiFetch<Array<{ id: string; name: string; slug: string; role?: string }>>('/organizations'),
  create: (data: { name: string; slug?: string }) =>
    apiFetch<{ id: string; name: string; slug: string }>('/organizations', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  get: (orgId: string) => apiFetch<unknown>(`/organizations/${orgId}`, { orgId }),
  update: (orgId: string, data: { name?: string; slug?: string }) =>
    apiFetch<{ id: string; name: string; slug: string }>(`/organizations/${orgId}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
      orgId,
    }),
  delete: (orgId: string) =>
    apiFetch<void>(`/organizations/${orgId}`, { method: 'DELETE', orgId }),
  getProjects: (orgId: string) =>
    apiFetch<Array<{ id: string; name: string; slug: string; organizationId: string }>>(
      `/organizations/${orgId}/projects`,
      { orgId },
    ),
  createProject: (orgId: string, data: { name: string; slug?: string }) =>
    apiFetch<{ id: string; name: string; slug: string; organizationId: string }>(
      `/organizations/${orgId}/projects`,
      { method: 'POST', body: JSON.stringify(data), orgId },
    ),
  updateProject: (orgId: string, projectId: string, data: { name: string; slug?: string }) =>
    apiFetch<{ id: string; name: string; slug: string; organizationId: string }>(
      `/organizations/${orgId}/projects/${projectId}`,
      { method: 'PATCH', body: JSON.stringify(data), orgId },
    ),
  deleteProject: (orgId: string, projectId: string) =>
    apiFetch<void>(`/organizations/${orgId}/projects/${projectId}`, { method: 'DELETE', orgId }),
  listMembers: async (orgId: string) => {
    const res = await apiFetch<unknown>(`/organizations/${orgId}/members`, { orgId });
    return asList(res);
  },
  changeMemberRole: (orgId: string, userId: string, role: string) =>
    apiFetch<void>(`/organizations/${orgId}/members/${userId}`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
      orgId,
    }),
  listRoles: async (orgId: string) => {
    const res = await apiFetch<unknown>(`/organizations/${orgId}/roles`, { orgId });
    return asList<{ name: string; permissions: string[] }>(res);
  },
  removeMember: (orgId: string, userId: string) =>
    apiFetch<void>(`/organizations/${orgId}/members/${userId}`, { method: 'DELETE', orgId }),
  transferOwnership: (orgId: string, userId: string) =>
    apiFetch<unknown>(`/organizations/${orgId}/transfer-ownership`, {
      method: 'POST',
      body: JSON.stringify({ userId, user_id: userId }),
      orgId,
    }),
  listInvitations: async (orgId: string) => {
    const res = await apiFetch<unknown>(`/organizations/${orgId}/invitations`, { orgId });
    return asList(res);
  },
  invite: (orgId: string, data: { email: string; role?: string }) =>
    apiFetch<unknown>(`/organizations/${orgId}/invitations`, {
      method: 'POST',
      body: JSON.stringify(data),
      orgId,
    }),
  revokeInvitation: (orgId: string, invitationId: string) =>
    apiFetch<void>(`/organizations/${orgId}/invitations/${invitationId}/revoke`, {
      method: 'POST',
      orgId,
    }),
  acceptInvitation: (token: string) =>
    apiFetch<unknown>('/invitations/accept', {
      method: 'POST',
      body: JSON.stringify({ token }),
    }),
};

export const projectsApi = {
  list: (orgId: string) => orgsApi.getProjects(orgId),
  create: (orgId: string, data: { name: string; slug?: string }) => orgsApi.createProject(orgId, data),
  get: (orgId: string, projectId: string) =>
    apiFetch<{ id: string; name: string; slug: string; organizationId: string }>(
      `/organizations/${orgId}/projects/${projectId}`,
      { orgId, projectId },
    ),
  update: (orgId: string, projectId: string, data: { name: string; slug?: string }) =>
    orgsApi.updateProject(orgId, projectId, data),
  delete: (orgId: string, projectId: string) => orgsApi.deleteProject(orgId, projectId),
};

// ---------------------------------------------------------------------------
// Jobs / queues / DLQ / workers / schedules
// ---------------------------------------------------------------------------

export const jobsApi = {
  list: async (params: {
    orgId: string;
    projectId: string;
    status?: string;
    queue?: string;
    limit?: number;
    offset?: number;
    cursor?: string;
  }) => {
    const q = new URLSearchParams();
    if (params.status) q.set('status', params.status);
    if (params.queue) q.set('queue', params.queue);
    if (params.limit) q.set('limit', String(params.limit));
    if (params.offset) q.set('offset', String(params.offset));
    if (params.cursor) q.set('cursor', params.cursor);
    const qs = q.toString() ? `?${q.toString()}` : '';
    const res = await apiFetch<Record<string, unknown>>(
      projectPath(params.orgId, params.projectId, `/jobs${qs}`),
      { orgId: params.orgId, projectId: params.projectId },
    );
    const data = asList(res);
    return { data, items: data, nextCursor: (res?.nextCursor as string | null) ?? null, total: data.length };
  },
  get: (jobId: string, tenant: { orgId: string; projectId: string }) => {
    const t = requireTenant(tenant);
    return apiFetch<Record<string, unknown>>(projectPath(t.orgId, t.projectId, `/jobs/${jobId}`), t);
  },
  enqueue: (
    tenant: { orgId: string; projectId: string },
    data: {
      queue?: string;
      jobType: string;
      payload: unknown;
      priority?: number;
      delaySeconds?: number;
      maxAttempts?: number;
      timeoutSeconds?: number;
      runAt?: string;
    },
    idempotencyKey?: string,
  ) => {
    const t = requireTenant(tenant);
    const key =
      idempotencyKey ||
      (typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `enq-${Date.now()}-${Math.random().toString(36).slice(2)}`);
    return apiFetch<Record<string, unknown>>(projectPath(t.orgId, t.projectId, '/jobs'), {
      method: 'POST',
      body: JSON.stringify(data),
      headers: { 'Idempotency-Key': key },
      ...t,
    });
  },
  cancel: (jobId: string, tenant: { orgId: string; projectId: string }) => {
    const t = requireTenant(tenant);
    return apiFetch<void>(projectPath(t.orgId, t.projectId, `/jobs/${jobId}/cancel`), {
      method: 'POST',
      ...t,
    });
  },
  replay: (jobId: string, tenant: { orgId: string; projectId: string }) => {
    const t = requireTenant(tenant);
    return apiFetch<unknown>(projectPath(t.orgId, t.projectId, `/jobs/${jobId}/replay`), {
      method: 'POST',
      ...t,
    });
  },
  timeline: (jobId: string, tenant: { orgId: string; projectId: string }) => {
    const t = requireTenant(tenant);
    return apiFetch<unknown>(projectPath(t.orgId, t.projectId, `/jobs/${jobId}/timeline`), t);
  },
  logs: (jobId: string, tenant: { orgId: string; projectId: string }) => {
    const t = requireTenant(tenant);
    return apiFetch<unknown>(projectPath(t.orgId, t.projectId, `/jobs/${jobId}/logs`), t);
  },
  logAccess: (jobId: string, logRefId: string, tenant: { orgId: string; projectId: string }) => {
    const t = requireTenant(tenant);
    return apiFetch<{ downloadUrl?: string }>(
      projectPath(t.orgId, t.projectId, `/jobs/${jobId}/logs/${logRefId}/access`),
      t,
    );
  },
};

export const deadLetterApi = {
  list: async (params: { orgId: string; projectId: string; limit?: number; cursor?: string }) => {
    const q = new URLSearchParams();
    if (params.limit) q.set('limit', String(params.limit));
    if (params.cursor) q.set('cursor', params.cursor);
    const qs = q.toString() ? `?${q.toString()}` : '';
    const res = await apiFetch<unknown>(
      projectPath(params.orgId, params.projectId, `/dead-letter-jobs${qs}`),
      { orgId: params.orgId, projectId: params.projectId },
    );
    return asList(res);
  },
};

export const queuesApi = {
  list: async (params: { orgId: string; projectId: string }) => {
    const res = await apiFetch<unknown>(projectPath(params.orgId, params.projectId, '/queues'), {
      orgId: params.orgId,
      projectId: params.projectId,
    });
    return asList(res);
  },
  get: (queueName: string, tenant: { orgId: string; projectId: string }) =>
    apiFetch<Record<string, unknown>>(
      projectPath(tenant.orgId, tenant.projectId, `/queues/${encodeURIComponent(queueName)}`),
      tenant,
    ),
  create: (tenant: { orgId: string; projectId: string }, data: Record<string, unknown>) =>
    apiFetch<unknown>(projectPath(tenant.orgId, tenant.projectId, '/queues'), {
      method: 'POST',
      body: JSON.stringify(data),
      ...tenant,
    }),
  pause: (queueName: string, tenant: { orgId: string; projectId: string }) =>
    apiFetch<void>(
      projectPath(tenant.orgId, tenant.projectId, `/queues/${encodeURIComponent(queueName)}`),
      { method: 'PATCH', body: JSON.stringify({ isPaused: true }), ...tenant },
    ),
  resume: (queueName: string, tenant: { orgId: string; projectId: string }) =>
    apiFetch<void>(
      projectPath(tenant.orgId, tenant.projectId, `/queues/${encodeURIComponent(queueName)}`),
      { method: 'PATCH', body: JSON.stringify({ isPaused: false }), ...tenant },
    ),
};

export const workersApi = {
  list: async (params: { orgId: string; projectId: string }) => {
    const res = await apiFetch<unknown>(projectPath(params.orgId, params.projectId, '/workers'), {
      orgId: params.orgId,
      projectId: params.projectId,
    });
    return asList(res);
  },
};

export const schedulesApi = {
  list: async (params: { orgId: string; projectId: string }) => {
    const res = await apiFetch<unknown>(projectPath(params.orgId, params.projectId, '/schedules'), {
      orgId: params.orgId,
      projectId: params.projectId,
    });
    return asList(res);
  },
  get: (scheduleId: string, tenant: { orgId: string; projectId: string }) =>
    apiFetch<Record<string, unknown>>(
      projectPath(tenant.orgId, tenant.projectId, `/schedules/${scheduleId}`),
      tenant,
    ),
  create: (params: { orgId: string; projectId: string; data: Record<string, unknown> }) =>
    apiFetch<unknown>(projectPath(params.orgId, params.projectId, '/schedules'), {
      method: 'POST',
      body: JSON.stringify(params.data),
      orgId: params.orgId,
      projectId: params.projectId,
    }),
  update: (scheduleId: string, tenant: { orgId: string; projectId: string }, data: Record<string, unknown>) =>
    apiFetch<unknown>(projectPath(tenant.orgId, tenant.projectId, `/schedules/${scheduleId}`), {
      method: 'PATCH',
      body: JSON.stringify(data),
      ...tenant,
    }),
  toggle: (scheduleId: string, enabled: boolean, tenant: { orgId: string; projectId: string }) => {
    const action = enabled ? 'resume' : 'pause';
    return apiFetch<unknown>(
      projectPath(tenant.orgId, tenant.projectId, `/schedules/${scheduleId}/${action}`),
      { method: 'POST', ...tenant },
    );
  },
  listRuns: async (scheduleId: string, tenant: { orgId: string; projectId: string }) => {
    const res = await apiFetch<unknown>(
      projectPath(tenant.orgId, tenant.projectId, `/schedules/${scheduleId}/runs`),
      tenant,
    );
    return asList(res);
  },
};

// ---------------------------------------------------------------------------
// Metrics / billing / notifications / API keys
// ---------------------------------------------------------------------------

export const metricsApi = {
  getOverview: (params: { orgId: string; projectId: string; query?: Record<string, string> }) => {
    const qs = params.query ? `?${new URLSearchParams(params.query)}` : '';
    return apiFetch<Record<string, unknown>>(
      projectPath(params.orgId, params.projectId, `/metrics/usage${qs}`),
      { orgId: params.orgId, projectId: params.projectId },
    );
  },
  getOrgUsage: (orgId: string, query?: Record<string, string>) => {
    const qs = query ? `?${new URLSearchParams(query)}` : '';
    return apiFetch<Record<string, unknown>>(`/organizations/${orgId}/metrics/usage${qs}`, { orgId });
  },
  listExports: async (orgId: string) => {
    const res = await apiFetch<unknown>(`/organizations/${orgId}/metrics/exports`, { orgId });
    return asList(res);
  },
  startExport: (orgId: string, data: Record<string, unknown>) =>
    apiFetch<unknown>(`/organizations/${orgId}/metrics/exports`, {
      method: 'POST',
      body: JSON.stringify(data),
      orgId,
    }),
  getExport: (orgId: string, exportId: string) =>
    apiFetch<unknown>(`/organizations/${orgId}/metrics/exports/${exportId}`, { orgId }),
};

/**
 * Billing API client.
 *
 * Checkout / portal (Paddle) — expected API contract if routes are missing:
 *
 * POST /v1/organizations/:orgId/billing/checkout
 *   Body: { targetPlanCode: string; billingInterval?: 'month'|'year'; successUrl?: string }
 *   → 200 { transactionId: string; checkoutUrl?: string }
 *   Server should call BillingUseCases.createCheckout (ensure customer + Paddle transaction).
 *
 * POST /v1/organizations/:orgId/billing/portal
 *   Body: {} (optional returnUrl)
 *   → 200 { portalUrl: string }
 *   Server should call BillingUseCases.createCustomerPortal.
 *
 * Paid upgrades must NOT use plan-change (returns JOBORC-BILLING-CHECKOUT_REQUIRED).
 * Free downgrades still use POST .../billing/plan-change.
 */
export const billingApi = {
  getCatalog: () => apiFetch<unknown>('/pricing/catalog'),
  getSubscription: (orgId: string) =>
    apiFetch<Record<string, unknown>>(`/organizations/${orgId}/billing/subscription`, { orgId }),
  changePlan: (orgId: string, data: Record<string, unknown>, idempotencyKey: string) =>
    apiFetch<unknown>(`/organizations/${orgId}/billing/plan-change`, {
      method: 'POST',
      body: JSON.stringify(data),
      orgId,
      headers: { 'Idempotency-Key': idempotencyKey },
    }),
  /**
   * Create a Paddle checkout transaction for a paid plan upgrade.
   * @see BillingUseCases.createCheckout
   */
  createCheckout: (
    orgId: string,
    data: {
      targetPlanCode: string;
      billingInterval?: 'month' | 'year';
      successUrl?: string;
      customerEmail?: string;
      target_plan_code?: string;
      billing_interval?: 'month' | 'year';
      success_url?: string;
      customer_email?: string;
    },
  ) =>
    apiFetch<{ transactionId: string; checkoutUrl?: string }>(
      `/organizations/${orgId}/billing/checkout`,
      {
        method: 'POST',
        body: JSON.stringify(data),
        orgId,
      },
    ),
  /**
   * Open Paddle customer portal (payment method / cancel).
   * @see BillingUseCases.createCustomerPortal
   */
  createPortal: (orgId: string, data?: { returnUrl?: string; return_url?: string }) =>
    apiFetch<{ portalUrl: string }>(`/organizations/${orgId}/billing/portal`, {
      method: 'POST',
      body: JSON.stringify(data ?? {}),
      orgId,
    }),
  setSpendLimit: (orgId: string, data: Record<string, unknown>) =>
    apiFetch<unknown>(`/organizations/${orgId}/billing/spend-limit`, {
      method: 'PUT',
      body: JSON.stringify(data),
      orgId,
    }),
  getUsage: (orgId: string) =>
    apiFetch<Record<string, unknown>>(`/organizations/${orgId}/billing/usage`, { orgId }),
  preview: (orgId: string, data: Record<string, unknown>) =>
    apiFetch<unknown>(`/organizations/${orgId}/billing/preview`, {
      method: 'POST',
      body: JSON.stringify(data),
      orgId,
    }),
  listInvoices: async (orgId: string) => {
    const res = await apiFetch<unknown>(`/organizations/${orgId}/billing/invoices`, { orgId });
    return asList(res);
  },
};

export const notificationsApi = {
  getPreferences: (orgId: string) =>
    apiFetch<Record<string, unknown>>(`/organizations/${orgId}/notification-preferences`, { orgId }),
  updatePreferences: (orgId: string, data: Record<string, unknown>) =>
    apiFetch<unknown>(`/organizations/${orgId}/notification-preferences`, {
      method: 'PUT',
      body: JSON.stringify(data),
      orgId,
    }),
  listEndpoints: async (orgId: string) => {
    const res = await apiFetch<unknown>(`/organizations/${orgId}/webhook-endpoints`, { orgId });
    return asList(res);
  },
  createEndpoint: (orgId: string, data: Record<string, unknown>) =>
    apiFetch<{ endpoint?: unknown; secret?: string }>(`/organizations/${orgId}/webhook-endpoints`, {
      method: 'POST',
      body: JSON.stringify(data),
      orgId,
    }),
  getEndpoint: (orgId: string, endpointId: string) =>
    apiFetch<Record<string, unknown>>(`/organizations/${orgId}/webhook-endpoints/${endpointId}`, {
      orgId,
    }),
  updateEndpoint: (orgId: string, endpointId: string, data: Record<string, unknown>) =>
    apiFetch<unknown>(`/organizations/${orgId}/webhook-endpoints/${endpointId}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
      orgId,
    }),
  deleteEndpoint: (orgId: string, endpointId: string) =>
    apiFetch<void>(`/organizations/${orgId}/webhook-endpoints/${endpointId}`, {
      method: 'DELETE',
      orgId,
    }),
  rotateSecret: (orgId: string, endpointId: string) =>
    apiFetch<{
      secret?: string;
      newSecret?: string;
      plaintextSecret?: string;
      graceExpiresAt?: string;
      endpoint?: unknown;
    }>(`/organizations/${orgId}/webhook-endpoints/${endpointId}/rotate-secret`, {
      method: 'POST',
      orgId,
    }),
  listDeliveries: async (orgId: string, endpointId: string) => {
    const res = await apiFetch<unknown>(
      `/organizations/${orgId}/webhook-endpoints/${endpointId}/deliveries`,
      { orgId },
    );
    return asList(res);
  },
  replayDelivery: (orgId: string, endpointId: string, deliveryId: string) =>
    apiFetch<unknown>(
      `/organizations/${orgId}/webhook-endpoints/${endpointId}/deliveries/${deliveryId}/replay`,
      { method: 'POST', orgId },
    ),
};

export const apiKeysApi = {
  list: async (params: { orgId: string; projectId: string }) => {
    const res = await apiFetch<unknown>(
      projectPath(params.orgId, params.projectId, '/api-keys'),
      { orgId: params.orgId, projectId: params.projectId },
    );
    return asList(res);
  },
  create: (params: { orgId: string; projectId: string; data: { name: string; scopes?: string[] } }) =>
    apiFetch<{ meta?: unknown; plaintextKey?: string; key?: string }>(
      projectPath(params.orgId, params.projectId, '/api-keys'),
      {
        method: 'POST',
        body: JSON.stringify(params.data),
        orgId: params.orgId,
        projectId: params.projectId,
      },
    ),
  revoke: (keyId: string, tenant: { orgId: string; projectId: string }) =>
    apiFetch<void>(projectPath(tenant.orgId, tenant.projectId, `/api-keys/${keyId}`), {
      method: 'DELETE',
      ...tenant,
    }),
  rotate: (keyId: string, tenant: { orgId: string; projectId: string }, data?: Record<string, unknown>) =>
    apiFetch<{ plaintextKey?: string; key?: string }>(
      projectPath(tenant.orgId, tenant.projectId, `/api-keys/${keyId}/rotate`),
      {
        method: 'POST',
        body: JSON.stringify(data ?? {}),
        ...tenant,
      },
    ),
};

export const auditApi = {
  list: async (orgId: string, query?: Record<string, string>) => {
    const params = new URLSearchParams();
    if (query) {
      for (const [key, value] of Object.entries(query)) {
        if (value) params.set(key, value);
      }
    }
    const qs = params.size > 0 ? `?${params.toString()}` : '';
    const res = await apiFetch<unknown>(`/organizations/${orgId}/audit${qs}`, { orgId });
    return mapAuditEvents(res);
  },
};

export const workflowsApi = {
  list: async (tenant: { orgId: string; projectId: string }) => {
    const res = await apiFetch<unknown>(
      projectPath(tenant.orgId, tenant.projectId, '/workflows'),
      tenant,
    );
    return asList(res);
  },
  create: async (
    tenant: { orgId: string; projectId: string },
    body: { name: string; definition: unknown; triggerKind?: string },
  ) =>
    apiFetch<Record<string, unknown>>(projectPath(tenant.orgId, tenant.projectId, '/workflows'), {
      ...tenant,
      method: 'POST',
      body: JSON.stringify(body),
    }),
  publish: async (tenant: { orgId: string; projectId: string }, workflowId: string) =>
    apiFetch<Record<string, unknown>>(
      projectPath(tenant.orgId, tenant.projectId, `/workflows/${workflowId}/publish`),
      { ...tenant, method: 'POST', body: '{}' },
    ),
  pause: async (tenant: { orgId: string; projectId: string }, workflowId: string) =>
    apiFetch<Record<string, unknown>>(
      projectPath(tenant.orgId, tenant.projectId, `/workflows/${workflowId}/pause`),
      { ...tenant, method: 'POST', body: '{}' },
    ),
  trigger: async (
    tenant: { orgId: string; projectId: string },
    workflowId: string,
    idempotencyKey: string,
  ) =>
    apiFetch<Record<string, unknown>>(
      projectPath(tenant.orgId, tenant.projectId, `/workflows/${workflowId}/trigger`),
      {
        ...tenant,
        method: 'POST',
        body: '{}',
        headers: { 'Idempotency-Key': idempotencyKey },
      },
    ),
  listExecutions: async (tenant: { orgId: string; projectId: string }, workflowId: string) => {
    const res = await apiFetch<unknown>(
      projectPath(tenant.orgId, tenant.projectId, `/workflows/${workflowId}/executions`),
      tenant,
    );
    return asList(res);
  },
  cancelExecution: async (
    tenant: { orgId: string; projectId: string },
    executionId: string,
  ) =>
    apiFetch<Record<string, unknown>>(
      projectPath(tenant.orgId, tenant.projectId, `/workflow-executions/${executionId}/cancel`),
      { ...tenant, method: 'POST', body: '{}' },
    ),
};

export const alertsApi = {
  list: async (tenant: { orgId: string; projectId: string }) => {
    const res = await apiFetch<unknown>(
      projectPath(tenant.orgId, tenant.projectId, '/alerts'),
      tenant,
    );
    return asList(res);
  },
  create: async (
    tenant: { orgId: string; projectId: string },
    body: {
      name: string;
      conditionType: string;
      threshold: number;
      windowSeconds?: number;
      cooldownSeconds?: number;
      severity?: string;
      description?: string;
    },
  ) =>
    apiFetch<Record<string, unknown>>(projectPath(tenant.orgId, tenant.projectId, '/alerts'), {
      ...tenant,
      method: 'POST',
      body: JSON.stringify(body),
    }),
  setEnabled: async (
    tenant: { orgId: string; projectId: string },
    alertId: string,
    enabled: boolean,
  ) =>
    apiFetch<Record<string, unknown>>(
      projectPath(
        tenant.orgId,
        tenant.projectId,
        `/alerts/${alertId}/${enabled ? 'enable' : 'disable'}`,
      ),
      { ...tenant, method: 'POST', body: '{}' },
    ),
  remove: async (tenant: { orgId: string; projectId: string }, alertId: string) =>
    apiFetch<unknown>(projectPath(tenant.orgId, tenant.projectId, `/alerts/${alertId}`), {
      ...tenant,
      method: 'DELETE',
    }),
};