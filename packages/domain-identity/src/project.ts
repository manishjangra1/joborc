/**
 * Project aggregate
 * Cited from /docs/04-backend/organizations/README.md and /docs/03-database/03-identity-organizations-schema.md
 */

export interface ProjectProps {
  id: string;
  organizationId: string;
  name: string;
  slug: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

export class Project {
  private props: ProjectProps;

  constructor(props: ProjectProps) {
    this.validateSlug(props.slug);
    this.props = { ...props };
  }

  static create(input: { id: string; organizationId: string; name: string; slug?: string; now?: Date }): Project {
    const now = input.now ?? new Date();
    const slug = input.slug ? Project.normalizeSlug(input.slug) : Project.slugify(input.name);
    return new Project({
      id: input.id,
      organizationId: input.organizationId,
      name: input.name.trim(),
      slug,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    });
  }

  static createDefault(input: { id: string; organizationId: string; now?: Date }): Project {
    return Project.create({
      id: input.id,
      organizationId: input.organizationId,
      name: 'Default Project',
      slug: 'default',
      now: input.now,
    });
  }

  get id(): string {
    return this.props.id;
  }

  get organizationId(): string {
    return this.props.organizationId;
  }

  get name(): string {
    return this.props.name;
  }

  get slug(): string {
    return this.props.slug;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  get updatedAt(): Date {
    return this.props.updatedAt;
  }

  get deletedAt(): Date | null {
    return this.props.deletedAt;
  }

  get isActive(): boolean {
    return this.props.deletedAt === null;
  }

  update(input: { name?: string; slug?: string }, now = new Date()): void {
    if (!this.isActive) {
      throw new Error('Cannot update soft-deleted project');
    }
    if (input.name !== undefined) {
      this.props.name = input.name.trim();
    }
    if (input.slug !== undefined) {
      const normalized = Project.normalizeSlug(input.slug);
      this.validateSlug(normalized);
      this.props.slug = normalized;
    }
    this.props.updatedAt = now;
  }

  softDelete(now = new Date()): void {
    this.props.deletedAt = now;
    this.props.updatedAt = now;
  }

  private validateSlug(slug: string): void {
    const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
    if (!slug || slug.length < 2 || slug.length > 64 || !slugRegex.test(slug)) {
      throw new Error(`Invalid project slug format: '${slug}'`);
    }
  }

  static normalizeSlug(slug: string): string {
    return slug.trim().toLowerCase();
  }

  static slugify(name: string): string {
    const slug = name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    return slug.length >= 2 ? slug : `proj-${slug || 'default'}`;
  }

  toJSON(): ProjectProps {
    return { ...this.props };
  }
}
