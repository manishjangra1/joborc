/**
 * @jobinn/cli — Command Execution Unit & Integration Tests (Offline / Mock)
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { runCli } from '../src/main.js';
import { ExitCode } from '../src/types/index.js';

describe('CLI Commands Execution', () => {
  it('runs "jobs --version" successfully', async () => {
    const code = await runCli(['--version']);
    assert.equal(code, ExitCode.SUCCESS);
  });

  it('runs "jobs --help" and exits with 0', async () => {
    const code = await runCli(['--help']);
    assert.equal(code, ExitCode.SUCCESS);
  });

  it('runs unknown command and exits with 2 (USAGE)', async () => {
    const code = await runCli(['nonexistent-command']);
    assert.equal(code, ExitCode.USAGE);
  });

  it('runs "jobs deploy" and exits with 15 (DEFERRED in MVP)', async () => {
    const code = await runCli(['deploy', '--json']);
    assert.equal(code, ExitCode.DEFERRED);
  });

  it('enqueues a job in mock mode with "jobs jobs enqueue"', async () => {
    const code = await runCli([
      'jobs',
      'enqueue',
      'email.send',
      '--payload',
      '{"to":"alice@example.com"}',
      '--offline',
      '--json',
    ]);
    assert.equal(code, ExitCode.SUCCESS);
  });

  it('runs "jobs queues list" in mock mode', async () => {
    const code = await runCli(['queues', 'list', '--offline', '--json']);
    assert.equal(code, ExitCode.SUCCESS);
  });

  it('runs "jobs dashboard" and outputs URL', async () => {
    const code = await runCli(['dashboard', '--json']);
    assert.equal(code, ExitCode.SUCCESS);
  });
});
