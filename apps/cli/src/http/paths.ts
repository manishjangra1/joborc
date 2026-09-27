/**
 * Build nested or key-scoped API paths for CLI HTTP calls.
 * When projectId is set → /v1/projects/{id}/...
 * When omitted → /v1/... (API resolves project from API key).
 */
export function projectResourcePath(
  projectId: string | null | undefined,
  resource: string,
  ...segments: string[]
): string {
  const base = projectId
    ? `/v1/projects/${encodeURIComponent(projectId)}/${resource}`
    : `/v1/${resource}`;

  if (segments.length === 0) return base;

  return `${base}/${segments.map((s) => encodeURIComponent(s)).join('/')}`;
}
