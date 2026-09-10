/**
 * OrganizationFactory — tenant-safe factory for Organization aggregates
 * Strictly per /docs/09-testing/02-unit-testing.md and /docs/03-database/01-data-architecture-tenancy.md
 */

import { Organization, OrganizationProps } from '@jobinn/domain-identity';
import { DeterministicIdGenerator } from '../ids/DeterministicIdGenerator.js';

export interface OrganizationBuildOverrides {
  id?: string;
  name?: string;
  slug?: string;
  createdAt?: Date;
  updatedAt?: Date;
  deletedAt?: Date | null;
}

export class OrganizationFactory {
  private static idGen = new DeterministicIdGenerator();

  /**
   * Build valid Organization aggregate with synthetic safe defaults
   */
  public static create(overrides: OrganizationBuildOverrides = {}): Organization {
    const id = overrides.id ?? this.idGen.nextUuidv7();
    const name = overrides.name ?? `Synthetic Org ${id.slice(-6)}`;
    const slug = overrides.slug ?? Organization.slugify(name);
    const now = overrides.createdAt ?? new Date('2026-01-01T00:00:00.000Z');

    const props: OrganizationProps = {
      id,
      name,
      slug,
      createdAt: now,
      updatedAt: overrides.updatedAt ?? now,
      deletedAt: overrides.deletedAt ?? null,
    };

    return new Organization(props);
  }

  /**
   * Build plain DTO/Props for DB seeding or contract testing
   */
  public static createProps(overrides: OrganizationBuildOverrides = {}): OrganizationProps {
    return this.create(overrides).toJSON();
  }
}
