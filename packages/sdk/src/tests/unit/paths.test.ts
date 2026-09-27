import { describe, it } from 'node:test';
import assert from 'node:assert';
import { projectResourcePath } from '../../http/paths.js';

describe('projectResourcePath', () => {
  it('builds nested paths when projectId is set', () => {
    assert.strictEqual(
      projectResourcePath('proj_1', 'jobs'),
      '/v1/projects/proj_1/jobs'
    );
    assert.strictEqual(
      projectResourcePath('proj_1', 'jobs', 'job-1', 'cancel'),
      '/v1/projects/proj_1/jobs/job-1/cancel'
    );
  });

  it('builds key-scoped paths when projectId is null', () => {
    assert.strictEqual(projectResourcePath(null, 'jobs'), '/v1/jobs');
    assert.strictEqual(
      projectResourcePath(null, 'jobs', 'job-1', 'cancel'),
      '/v1/jobs/job-1/cancel'
    );
    assert.strictEqual(projectResourcePath(null, 'worker', 'claim'), '/v1/worker/claim');
  });
});
