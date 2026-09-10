/**
 * @jobinn/cli — HTTP API Client Helper for Identity, Keys, and Logs endpoints (JOBINN-P8-01 / P2-11)
 */
import { ResolvedConfig } from '../types/index.js';
import {
  JobinnApiError,
  JobinnAuthenticationError,
  JobinnNotFoundError,
  JobinnPermissionError,
  JobinnTransportError,
} from '@jobinn/sdk';

export class CliHttpClient {
  constructor(private readonly config: ResolvedConfig) {}

  async request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const url = `${this.config.baseUrl}${path.startsWith('/') ? path : `/${path}`}`;
    const headers: Record<string, string> = {
      'content-type': 'application/json',
      'user-agent': 'Jobinn-CLI/0.1.0 (Node.js)',
    };

    if (this.config.apiKey) {
      headers['authorization'] = `Bearer ${this.config.apiKey}`;
    } else if (this.config.accessToken) {
      headers['authorization'] = `Bearer ${this.config.accessToken}`;
    }

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), this.config.timeoutMs || 30000);

      const res = await fetch(url, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });

      clearTimeout(timer);

      if (!res.ok) {
        let errData: any = {};
        try {
          errData = await res.json();
        } catch {
          errData = { detail: await res.text().catch(() => 'Request failed') };
        }

        const msg = errData.detail || errData.message || `HTTP ${res.status} ${res.statusText}`;
        const code = errData.code;
        const requestId = errData.requestId || res.headers.get('x-request-id') || undefined;

        if (res.status === 401) {
          throw new JobinnAuthenticationError(msg, { code, requestId });
        }
        if (res.status === 403) {
          throw new JobinnPermissionError(msg, { code, requestId });
        }
        if (res.status === 404) {
          throw new JobinnNotFoundError(msg, { code, requestId });
        }
        throw new JobinnApiError(msg, { status: res.status, code, requestId });
      }

      if (res.status === 204) {
        return undefined as unknown as T;
      }

      return (await res.json()) as T;
    } catch (err: unknown) {
      if (err instanceof JobinnAuthenticationError ||
          err instanceof JobinnPermissionError ||
          err instanceof JobinnNotFoundError ||
          err instanceof JobinnApiError) {
        throw err;
      }
      throw new JobinnTransportError(
        err instanceof Error ? err.message : String(err),
        { code: 'JOBINN-TRANSPORT-ERROR' }
      );
    }
  }

  get<T>(path: string): Promise<T> {
    return this.request<T>('GET', path);
  }

  post<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>('POST', path, body);
  }

  delete<T>(path: string): Promise<T> {
    return this.request<T>('DELETE', path);
  }
}
