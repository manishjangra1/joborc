export interface JobLogRefView {
  id: string;
  jobId: string;
  attemptId: string | null;
  blobKey: string;
  contentType: string;
  byteSize: number;
  contentSha256: string | null;
  compression: string | null;
  createdAt: string;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
}

/** Reads `{ object: 'job_logs', logRefs }` from the jobs logs API. */
export function mapLogRefs(raw: unknown): JobLogRefView[] {
  const root = asRecord(raw);
  const refs = Array.isArray(raw) ? raw : Array.isArray(root.logRefs) ? root.logRefs : [];
  return refs.map((item) => {
    const ref = asRecord(item);
    return {
      id: String(ref.id ?? ''),
      jobId: String(ref.jobId ?? ''),
      attemptId: (ref.attemptId as string | null | undefined) ?? null,
      blobKey: String(ref.blobKey ?? ''),
      contentType: String(ref.contentType ?? ''),
      byteSize: Number(ref.byteSize ?? 0),
      contentSha256: (ref.contentSha256 as string | null | undefined) ?? null,
      compression: (ref.compression as string | null | undefined) ?? null,
      createdAt: String(ref.createdAt ?? ''),
    };
  });
}
