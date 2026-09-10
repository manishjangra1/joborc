import type { ApiProblemDetails } from '../types/common.js';
import { getSession } from './session.js';

export class DashboardApiError extends Error {
  public readonly status: number;
  public readonly problem: ApiProblemDetails;

  constructor(status: number, problem: ApiProblemDetails) {
    super(problem.detail || problem.title || `API error ${status}`);
    this.name = 'DashboardApiError';
    this.status = status;
    this.problem = problem;
  }
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  headers?: Record<string, string>;
  body?: unknown;
  params?: Record<string, string | number | boolean | undefined>;
}

/**
 * Typed client for public /v1 APIs and BFF routes.
 * Enforces tenant project/organization headers and handles Problem+JSON responses.
 */
export async function apiClient<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const session = getSession();
  const headers: Record<string, string> = {
    'Accept': 'application/json',
    'Content-Type': 'application/json',
    'X-Jobinn-Organization-Id': session.organization.id,
    'X-Jobinn-Project-Id': session.project.id,
    ...(options.headers || {}),
  };

  let url = path;
  if (options.params) {
    const query = new URLSearchParams();
    for (const [key, val] of Object.entries(options.params)) {
      if (val !== undefined) {
        query.append(key, String(val));
      }
    }
    const qs = query.toString();
    if (qs) {
      url += (url.includes('?') ? '&' : '?') + qs;
    }
  }

  // In test/mock environment or browser fetch
  if (typeof fetch === 'function') {
    const response = await fetch(url, {
      method: options.method || 'GET',
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
    });

    if (!response.ok) {
      let problem: ApiProblemDetails;
      try {
        problem = await response.json();
      } catch {
        problem = {
          type: 'https://jobinn.io/errors/http-error',
          title: response.statusText,
          status: response.status,
        };
      }
      throw new DashboardApiError(response.status, problem);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return (await response.json()) as T;
  }

  throw new Error('fetch is not defined in current environment');
}
