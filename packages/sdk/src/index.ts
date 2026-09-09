/**
 * @jobinn/sdk — Official Node.js SDK for Jobinn.
 * Hero export surface: `jobs.enqueue(...)` (PC-01).
 * Full client implementation deferred to Phase 12 Pack 12 (12-node-sdk.md).
 */
export const SDK_VERSION = '0.1.0';

export interface JobsClientPlaceholder {
  enqueue: (jobType: string, payload: unknown, options?: unknown) => Promise<{ id: string }>;
}
