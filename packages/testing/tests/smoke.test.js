import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG_VERSION } from '@joborc/config';
import { CONTRACTS_JOBS_VERSION } from '@joborc/contracts-jobs';
import { CONTRACTS_IDENTITY_VERSION } from '@joborc/contracts-identity';
import { DOMAIN_JOBS_PACKAGE } from '@joborc/domain-jobs';
import { APPLICATION_JOBS_PACKAGE } from '@joborc/application-jobs';
import { INFRA_JOBS_POSTGRES_PACKAGE } from '@joborc/infra-jobs-postgres';
import { SDK_VERSION } from '@joborc/sdk';
import { getHealthStatus } from '@joborc/api/routes/health.js';
import { FakeClock, SeededRng, DeterministicIdGenerator, TESTING_VERSION } from '../dist/index.js';

test('Monorepo workspace resolution and testing harness smoke test', () => {
  assert.equal(CONFIG_VERSION, '0.1.0', '@joborc/config resolves');
  assert.equal(CONTRACTS_JOBS_VERSION, '0.1.0', '@joborc/contracts-jobs resolves');
  assert.equal(CONTRACTS_IDENTITY_VERSION, '0.1.0', '@joborc/contracts-identity resolves');
  assert.equal(DOMAIN_JOBS_PACKAGE, '@joborc/domain-jobs', '@joborc/domain-jobs resolves');
  assert.equal(APPLICATION_JOBS_PACKAGE, '@joborc/application-jobs', '@joborc/application-jobs resolves');
  assert.equal(INFRA_JOBS_POSTGRES_PACKAGE, '@joborc/infra-jobs-postgres', '@joborc/infra-jobs-postgres resolves');
  assert.equal(SDK_VERSION, '0.1.0', '@joborc/sdk resolves');
  assert.equal(TESTING_VERSION, '0.1.0', '@joborc/testing version resolves');

  const health = getHealthStatus();
  assert.equal(health.status, 'ok', '@joborc/api health stub resolves');

  const clock = new FakeClock();
  assert.ok(clock.now());

  const rng = new SeededRng(100);
  assert.ok(rng.nextFloat() >= 0);

  const idGen = new DeterministicIdGenerator();
  assert.ok(idGen.nextUuidv7());
});
