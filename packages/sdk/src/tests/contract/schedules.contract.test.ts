import { describe, it } from 'node:test';
import assert from 'node:assert';
import { createJobinn } from '../../client.js';
import { JobinnNotFoundError } from '../../errors/types.js';

describe('Schedules Resource Contract (P7-02 / P7-03 / P4-SCH-API)', () => {
  const projectId = '018f3a74-9f88-7f91-88f1-5f0c5a2c4e11';
  const apiKey = 'jk_test_mock_key';

  it('performs create schedule with POST /v1/projects/{projectId}/schedules', async () => {
    let capturedBody: any;

    const mockFetch = (async (_url: string, init?: RequestInit) => {
      capturedBody = init?.body ? JSON.parse(init.body as string) : undefined;
      return new Response(
        JSON.stringify({
          id: 'sch-123',
          projectId,
          name: 'daily-report',
          cron: '0 9 * * *',
          jobType: 'reports.generate',
          isPaused: false,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }),
        { status: 201, headers: { 'content-type': 'application/json' } }
      );
    }) as any;

    const client = createJobinn({
      apiKey,
      projectId,
      baseUrl: 'http://localhost:8787',
      fetch: mockFetch,
    });

    const schedule = await client.schedules.create({
      name: 'daily-report',
      cron: '0 9 * * *',
      jobType: 'reports.generate',
    });

    assert.strictEqual(schedule.name, 'daily-report');
    assert.strictEqual(schedule.cron, '0 9 * * *');
    assert.strictEqual(capturedBody.jobType, 'reports.generate');
  });

  it('maps server 404 when scheduler feature flag is disabled to JobinnNotFoundError', async () => {
    const mockFetch = (async () => {
      return new Response(
        JSON.stringify({
          code: 'JOBINN-SCHEDULES-DISABLED',
          status: 404,
          detail: 'Schedules feature is disabled on this server.',
        }),
        { status: 404, headers: { 'content-type': 'application/problem+json' } }
      );
    }) as any;

    const client = createJobinn({
      apiKey,
      projectId,
      baseUrl: 'http://localhost:8787',
      fetch: mockFetch,
    });

    await assert.rejects(
      () => client.schedules.get('sch-123'),
      (err) => err instanceof JobinnNotFoundError && err.code === 'JOBINN-SCHEDULES-DISABLED'
    );
  });
});
