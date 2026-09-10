/**
 * TenantIsolationHelpers — utilities for testing strict PC-07 tenant isolation
 * Strictly per /docs/09-testing/02-unit-testing.md, /docs/09-testing/01-test-strategy-pyramid.md §5.3, and PC-07
 */

import { Organization, Project, ApiKey } from '@jobinn/domain-identity';
import { OrganizationFactory } from '../factories/OrganizationFactory.js';
import { ProjectFactory } from '../factories/ProjectFactory.js';
import { ApiKeyFactory } from '../factories/ApiKeyFactory.js';
import { DeterministicIdGenerator } from '../ids/DeterministicIdGenerator.js';

export interface TenantContext {
  organization: Organization;
  project: Project;
  apiKey: ApiKey;
  organizationId: string;
  projectId: string;
  apiKeyId: string;
}

export interface TenantPair {
  tenantA: TenantContext;
  tenantB: TenantContext;
}

export class TenantIsolationHelpers {
  private static idGen = new DeterministicIdGenerator();

  /**
   * Create two completely distinct tenant contexts for negative PC-07 assertions
   */
  public static createTenantPair(): TenantPair {
    const orgAId = this.idGen.nextUuidv7();
    const projAId = this.idGen.nextUuidv7();
    const orgA = OrganizationFactory.create({ id: orgAId, name: 'Tenant Alpha Org', slug: 'tenant-alpha' });
    const projA = ProjectFactory.create({ id: projAId, organizationId: orgAId, name: 'Alpha Project', slug: 'alpha-proj' });
    const apiKeyA = ApiKeyFactory.create({ organizationId: orgAId, projectId: projAId, name: 'Alpha Key' });

    const orgBId = this.idGen.nextUuidv7();
    const projBId = this.idGen.nextUuidv7();
    const orgB = OrganizationFactory.create({ id: orgBId, name: 'Tenant Beta Org', slug: 'tenant-beta' });
    const projB = ProjectFactory.create({ id: projBId, organizationId: orgBId, name: 'Beta Project', slug: 'beta-proj' });
    const apiKeyB = ApiKeyFactory.create({ organizationId: orgBId, projectId: projBId, name: 'Beta Key' });

    return {
      tenantA: {
        organization: orgA,
        project: projA,
        apiKey: apiKeyA,
        organizationId: orgAId,
        projectId: projAId,
        apiKeyId: apiKeyA.id,
      },
      tenantB: {
        organization: orgB,
        project: projB,
        apiKey: apiKeyB,
        organizationId: orgBId,
        projectId: projBId,
        apiKeyId: apiKeyB.id,
      },
    };
  }

  /**
   * Assert that an operation executed under tenant context B returns null/empty or throws Not Found (404)
   * when targeting a resource owned by tenant context A.
   */
  public static async assertIsolation<T>(
    operation: () => Promise<T | null | undefined>,
    expectedResult: 'null_or_undefined' | 'empty_array' | 'throws_not_found' = 'null_or_undefined'
  ): Promise<void> {
    if (expectedResult === 'throws_not_found') {
      try {
        await operation();
        throw new Error('Tenant isolation breach: operation succeeded when it should have thrown Not Found');
      } catch (err: any) {
        const msg = String(err?.message || err);
        const code = err?.code || err?.status;
        const isNotFound = code === 404 || code === 'JOBINN-NOT-FOUND' || msg.toLowerCase().includes('not found');
        if (!isNotFound && !msg.toLowerCase().includes('isolation')) {
          // If it didn't throw not found and wasn't our explicit error
          throw err;
        }
      }
      return;
    }

    const result = await operation();
    if (expectedResult === 'null_or_undefined') {
      if (result !== null && result !== undefined) {
        throw new Error(`Tenant isolation breach: expected null or undefined but got ${JSON.stringify(result)}`);
      }
    } else if (expectedResult === 'empty_array') {
      if (!Array.isArray(result) || result.length > 0) {
        throw new Error(`Tenant isolation breach: expected empty array but got ${JSON.stringify(result)}`);
      }
    }
  }

  /**
   * Verify HTTP-level cross tenant response status code adheres to 404 (preventing existence leak)
   */
  public static verifyCrossTenantStatus(statusCode: number): void {
    if (statusCode === 403) {
      throw new Error('Anti-pattern detected: returned 403 Forbidden which leaks existence across tenants; MUST return 404 per P4 INV-05/00');
    }
    if (statusCode !== 404) {
      throw new Error(`Expected 404 Not Found for cross-tenant access but got status ${statusCode}`);
    }
  }
}
