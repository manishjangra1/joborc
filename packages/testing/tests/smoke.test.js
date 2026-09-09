import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG_VERSION } from '@jobinn/config';
import { CONTRACTS_JOBS_VERSION } from '@jobinn/contracts-jobs';
import { CONTRACTS_IDENTITY_VERSION } from '@jobinn/contracts-identity';
import { DOMAIN_JOBS_PACKAGE } from '@jobinn/domain-jobs';
import { APPLICATION_JOBS_PACKAGE } from '@jobinn/application-jobs';
import { INFRA_JOBS_POSTGRES_PACKAGE } from '@jobinn/infra-jobs-postgres';
import { SDK_VERSION } from '@jobinn/sdk';
import { getHealthStatus } from '@jobinn/api/routes/health.js';

test('Monorepo workspace resolution smoke test', () => {
  assert.equal(CONFIG_VERSION, '0.1.0', '@jobinn/config resolves');
  assert.equal(CONTRACTS_JOBS_VERSION, '0.1.0', '@jobinn/contracts-jobs resolves');
  assert.equal(CONTRACTS_IDENTITY_VERSION, '0.1.0', '@jobinn/contracts-identity resolves');
  assert.equal(DOMAIN_JOBS_PACKAGE, '@jobinn/domain-jobs', '@jobinn/domain-jobs resolves');
  assert.equal(APPLICATION_JOBS_PACKAGE, '@jobinn/application-jobs', '@jobinn/application-jobs resolves');
  assert.equal(INFRA_JOBS_POSTGRES_PACKAGE, '@jobinn/infra-jobs-postgres', '@jobinn/infra-jobs-postgres resolves');
  assert.equal(SDK_VERSION, '0.1.0', '@jobinn/sdk resolves');
  
  const health = getHealthStatus();
  assert.equal(health.status, 'ok', '@jobinn/api health stub resolves');
});
