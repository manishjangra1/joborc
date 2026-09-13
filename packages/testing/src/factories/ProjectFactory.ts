/**
 * ProjectFactory — tenant-safe factory for Project aggregates
 * Strictly per /docs/09-testing/02-unit-testing.md and PC-07
 */

import { Project, ProjectProps } from '@joborc/domain-identity';
import { DeterministicIdGenerator } from '../ids/DeterministicIdGenerator.js';

export interface ProjectBuildOverrides {
  id?: string;
  organizationId?: string;
  name?: string;
  slug?: string;
  createdAt?: Date;
  updatedAt?: Date;
  deletedAt?: Date | null;
}

export class ProjectFactory {
  private static idGen = new DeterministicIdGenerator();

  /**
   * Build valid Project aggregate with synthetic safe defaults
   */
  public static create(overrides: ProjectBuildOverrides = {}): Project {
    const id = overrides.id ?? this.idGen.nextUuidv7();
    const organizationId = overrides.organizationId ?? this.idGen.nextUuidv7();
    const name = overrides.name ?? `Synthetic Project ${id.slice(-6)}`;
    const slug = overrides.slug ?? Project.slugify(name);
    const now = overrides.createdAt ?? new Date('2026-01-01T00:00:00.000Z');

    const props: ProjectProps = {
      id,
      organizationId,
      name,
      slug,
      createdAt: now,
      updatedAt: overrides.updatedAt ?? now,
      deletedAt: overrides.deletedAt ?? null,
    };

    return new Project(props);
  }

  /**
   * Build plain DTO/Props
   */
  public static createProps(overrides: ProjectBuildOverrides = {}): ProjectProps {
    return this.create(overrides).toJSON();
  }
}
