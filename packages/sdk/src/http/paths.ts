/**
 * Build project-scoped or key-scoped API paths.
 * When projectId is set → nested /v1/projects/{id}/...
 * When omitted → key-scoped /v1/... (server resolves project from API key).
 */
export function projectResourcePath(
  projectId: string | null,
  resource: string,
  ...segments: string[]
): string {
  const base = projectId
    ? `/v1/projects/${encodeURIComponent(projectId)}/${resource}`
    : `/v1/${resource}`;

  if (segments.length === 0) return base;

  const suffix = segments
    .map((s) => encodeURIComponent(s))
    .join('/');
  return `${base}/${suffix}`;
}
