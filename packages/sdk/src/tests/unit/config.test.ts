import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert';
import { resolveConfig, DEFAULT_PRODUCTION_BASE_URL } from '../../config.js';
import { JobOrcAuthenticationError, JobOrcValidationError } from '../../errors/types.js';

describe('Configuration Resolution (P7-06)', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    delete process.env.JOBORC_API_KEY;
    delete process.env.JOBORC_BASE_URL;
    delete process.env.JOBORC_PROJECT_ID;
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it('resolves config from explicit options over environment variables', () => {
    process.env.JOBORC_API_KEY = 'jk_env_key';
    process.env.JOBORC_PROJECT_ID = 'env_proj_id';
    process.env.JOBORC_BASE_URL = 'http://localhost:8787';

    const config = resolveConfig({
      apiKey: 'jk_explicit_key',
      projectId: 'explicit_proj_id',
      baseUrl: 'http://127.0.0.1:9000',
    });

    assert.strictEqual(config.apiKey, 'jk_explicit_key');
    assert.strictEqual(config.projectId, 'explicit_proj_id');
    assert.strictEqual(config.baseUrl, 'http://127.0.0.1:9000');
  });

  it('falls back to environment variables when options are omitted', () => {
    process.env.JOBORC_API_KEY = 'jk_env_key';
    process.env.JOBORC_PROJECT_ID = 'env_proj_id';
    process.env.JOBORC_BASE_URL = 'http://localhost:8787';

    const config = resolveConfig({});
    assert.strictEqual(config.apiKey, 'jk_env_key');
    assert.strictEqual(config.projectId, 'env_proj_id');
    assert.strictEqual(config.baseUrl, 'http://localhost:8787');
  });

  it('throws JobOrcAuthenticationError when apiKey is missing', () => {
    assert.throws(
      () => resolveConfig({ projectId: 'proj-1' }),
      (err) => err instanceof JobOrcAuthenticationError && err.code === 'JOBORC-AUTH-MISSING_KEY'
    );
  });

  it('allows omitting projectId (key-scoped routes)', () => {
    const config = resolveConfig({
      apiKey: 'jk_test_key',
      baseUrl: 'http://localhost:8080',
    });
    assert.strictEqual(config.projectId, null);
    assert.strictEqual(config.apiKey, 'jk_test_key');
  });

  it('defaults baseUrl to production URL when baseUrl is omitted', () => {
    const config = resolveConfig({
      apiKey: 'jk_test_key',
    });
    assert.strictEqual(config.baseUrl, DEFAULT_PRODUCTION_BASE_URL);
    assert.strictEqual(config.projectId, null);
  });

  it('normalizes baseUrl by stripping trailing slashes and /v1 suffix', () => {
    const config = resolveConfig({
      apiKey: 'jk_key',
      projectId: 'proj_1',
      baseUrl: 'https://api.example.com/v1/',
    });
    assert.strictEqual(config.baseUrl, 'https://api.example.com');
  });

  it('rejects unencrypted HTTP for non-localhost without allowInsecureHttp', () => {
    assert.throws(
      () =>
        resolveConfig({
          apiKey: 'jk_key',
          projectId: 'proj_1',
          baseUrl: 'http://api.remotehost.com',
        }),
      (err) => err instanceof JobOrcValidationError && err.code === 'JOBORC-SECURITY-INSECURE_HTTP'
    );
  });

  it('allows unencrypted HTTP for localhost', () => {
    const config = resolveConfig({
      apiKey: 'jk_key',
      projectId: 'proj_1',
      baseUrl: 'http://localhost:8787',
    });
    assert.strictEqual(config.baseUrl, 'http://localhost:8787');
  });

  it('allows unencrypted HTTP for non-localhost when allowInsecureHttp is true', () => {
    const config = resolveConfig({
      apiKey: 'jk_key',
      projectId: 'proj_1',
      baseUrl: 'http://api.internal.corp',
      allowInsecureHttp: true,
    });
    assert.strictEqual(config.baseUrl, 'http://api.internal.corp');
  });

  it('rejects baseUrl with embedded user credentials', () => {
    assert.throws(
      () =>
        resolveConfig({
          apiKey: 'jk_key',
          projectId: 'proj_1',
          baseUrl: 'https://user:pass@example.com',
        }),
      (err) => err instanceof JobOrcValidationError && err.code === 'JOBORC-SECURITY-USERINFO_IN_URL'
    );
  });
});
