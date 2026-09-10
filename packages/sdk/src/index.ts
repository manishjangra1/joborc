/**
 * @jobinn/sdk — Official Node.js / TypeScript SDK for Jobinn
 *
 * North-star PC-01:
 * ```ts
 * import { createJobinn } from '@jobinn/sdk';
 * const jobinn = createJobinn({ apiKey, projectId });
 * await jobinn.jobs.enqueue('email.send', { to: 'user@example.com' });
 * ```
 */

export { createJobinn, JobinnClientImpl } from './client.js';
export type { JobinnClientOptions, ResolvedJobinnConfig } from './config.js';
export { SDK_VERSION, SDK_USER_AGENT } from './version.js';

// Re-export error classes and helpers
export * from './errors/index.js';

// Re-export public types
export * from './types/public.js';

// Re-export HTTP transport interfaces for test mocks
export type { HttpTransport, HttpRequest, HttpResponse } from './http/transport.js';
export { DefaultHttpTransport } from './http/transport.js';
