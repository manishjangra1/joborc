/**
 * @joborc/sdk — Official Node.js / TypeScript SDK for JobOrc
 *
 * North-star PC-01:
 * ```ts
 * import { createJobOrc } from '@joborc/sdk';
 * const joborc = createJobOrc({ apiKey, projectId });
 * await joborc.jobs.enqueue('email.send', { to: 'user@example.com' });
 * ```
 */

export { createJobOrc, JobOrcClientImpl } from './client.js';
export type { JobOrcClientOptions, ResolvedJobOrcConfig } from './config.js';
export { SDK_VERSION, SDK_USER_AGENT } from './version.js';

// Re-export error classes and helpers
export * from './errors/index.js';

// Re-export public types
export * from './types/public.js';

// Re-export webhook helpers
export * from './webhooks/index.js';

// Re-export HTTP transport interfaces for test mocks
export type { HttpTransport, HttpRequest, HttpResponse } from './http/transport.js';
export { DefaultHttpTransport } from './http/transport.js';
