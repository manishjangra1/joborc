/**
 * @jobinn/cli — Config Precedence Unit Tests (ADR-P8-CFG)
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { resolveConfig, DEFAULT_BASE_URL } from '../src/config/load-config.js';
import { CredentialsStore } from '../src/types/index.js';

describe('Config Precedence (ADR-P8-CFG)', () => {
  it('resolves built-in defaults when flags, env, and files are absent', async () => {
    const config = await resolveConfig({
      flags: {},
      env: {},
      cwd: '/tmp/nonexistent-jobinn-dir-' + Date.now(),
    });

    assert.equal(config.baseUrl, DEFAULT_BASE_URL);
    assert.equal(config.profile, 'default');
    assert.equal(config.projectId, null);
    assert.equal(config.apiKey, null);
    assert.equal(config.sources.baseUrl, 'default');
  });

  it('flags override env and default baseUrl', async () => {
    const config = await resolveConfig({
      flags: { baseUrl: 'https://flag.jobinn.dev' },
      env: { JOBINN_BASE_URL: 'https://env.jobinn.dev' },
      cwd: '/tmp/nonexistent-jobinn-dir-' + Date.now(),
    });

    assert.equal(config.baseUrl, 'https://flag.jobinn.dev');
    assert.equal(config.sources.baseUrl, 'flag');
  });

  it('env overrides defaults for project and api key', async () => {
    const config = await resolveConfig({
      flags: {},
      env: {
        JOBINN_PROJECT_ID: 'proj_env_123',
        JOBINN_API_KEY: 'jk_env_secret123',
      },
      cwd: '/tmp/nonexistent-jobinn-dir-' + Date.now(),
    });

    assert.equal(config.projectId, 'proj_env_123');
    assert.equal(config.apiKey, 'jk_env_secret123');
    assert.equal(config.sources.projectId, 'env');
    assert.equal(config.sources.apiKey, 'env');
  });

  it('flag overrides env for project and api key', async () => {
    const config = await resolveConfig({
      flags: {
        project: 'proj_flag_999',
        apiKey: 'jk_flag_secret999',
      },
      env: {
        JOBINN_PROJECT_ID: 'proj_env_123',
        JOBINN_API_KEY: 'jk_env_secret123',
      },
      cwd: '/tmp/nonexistent-jobinn-dir-' + Date.now(),
    });

    assert.equal(config.projectId, 'proj_flag_999');
    assert.equal(config.apiKey, 'jk_flag_secret999');
    assert.equal(config.sources.projectId, 'flag');
    assert.equal(config.sources.apiKey, 'flag');
  });

  it('resolves credentials from CredentialsStore when env/flags are absent', async () => {
    const mockStore: CredentialsStore = {
      async get(profile: string) {
        if (profile === 'custom-profile') {
          return { apiKey: 'jk_store_custom', tokenType: 'api_key' };
        }
        return null;
      },
      async set() {},
      async delete() {},
    };

    const config = await resolveConfig({
      flags: { profile: 'custom-profile' },
      env: {},
      credentialsStore: mockStore,
      cwd: '/tmp/nonexistent-jobinn-dir-' + Date.now(),
    });

    assert.equal(config.profile, 'custom-profile');
    assert.equal(config.apiKey, 'jk_store_custom');
    assert.equal(config.sources.apiKey, 'credentials');
  });
});
