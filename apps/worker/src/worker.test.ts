import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createWorkerContainer, WorkerContainer } from './composition-root.js';

describe('apps/worker — Worker Runtime Background Services', () => {
  let container: WorkerContainer;

  beforeEach(() => {
    container = createWorkerContainer({
      NODE_ENV: 'test',
      WORKER_CONCURRENCY: '16',
      LEASE_RECLAIM_INTERVAL_MS: '500',
      VISIBILITY_TIMEOUT_SECONDS: '30',
    });
  });

  it('creates worker container with storage and runtime subsystems', () => {
    assert.equal(container.concurrency, 16);
    assert.ok(container.storage.orphanGcUseCase);
    assert.ok(container.runtime.reclaimStalledLeasesUseCase);
    assert.ok(container.runtime.leaseReclaimerRunner);
    assert.ok(container.platform.auditUseCases);
    assert.ok(container.platform.alertUseCases);
  });

  it('starts and stops lease reclaimer runner cleanly', async () => {
    const runner = container.runtime.leaseReclaimerRunner;
    const res = await runner.tick();
    assert.equal(res.scanned, 0);
    assert.equal(res.reclaimed, 0);

    runner.start();
    runner.stop();
  });

  it('boots without JOBORC_ORG_ID / JOBORC_PROJECT_ID (platform multi-tenant reclaim)', () => {
    const c = createWorkerContainer({ NODE_ENV: 'test' });
    assert.ok(c.runtime.leaseReclaimerRunner);
  });
});
