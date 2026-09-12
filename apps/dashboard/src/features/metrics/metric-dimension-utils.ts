import { formatNumber } from '@/lib/format';

export interface FormattedDimension {
  key: string;
  rawKey: string;
  label: string;
  value: string;
  numericValue: number;
  category: 'executions' | 'compute' | 'general';
}

export interface TimeSeriesPoint {
  t: string;
  rawTime: string;
  executions: number;
  computeLe1s?: number;
  computeLe10s?: number;
  computeLe60s?: number;
  computeLe15m?: number;
  computeGt15m?: number;
  failures?: number;
  [key: string]: string | number | undefined;
}

const KNOWN_LABELS: Record<string, { label: string; category: FormattedDimension['category'] }> = {
  executions: { label: 'Executions', category: 'executions' },
  'computeBuckets.le1s': { label: 'Compute ≤ 1s', category: 'compute' },
  'computeBuckets.le10s': { label: 'Compute ≤ 10s', category: 'compute' },
  'computeBuckets.le60s': { label: 'Compute ≤ 60s', category: 'compute' },
  'computeBuckets.le15m': { label: 'Compute ≤ 15m', category: 'compute' },
  'computeBuckets.gt15m': { label: 'Compute > 15m', category: 'compute' },
  compute_b_le_1s: { label: 'Compute ≤ 1s', category: 'compute' },
  compute_b_le_10s: { label: 'Compute ≤ 10s', category: 'compute' },
  compute_b_le_60s: { label: 'Compute ≤ 60s', category: 'compute' },
  compute_b_le_15m: { label: 'Compute ≤ 15m', category: 'compute' },
  compute_b_gt_15m: { label: 'Compute > 15m', category: 'compute' },
  failures: { label: 'Failures', category: 'executions' },
  jobs: { label: 'Jobs', category: 'executions' },
};

export function formatDimensionKey(rawKey: string): {
  label: string;
  category: FormattedDimension['category'];
} {
  if (KNOWN_LABELS[rawKey]) {
    return KNOWN_LABELS[rawKey];
  }

  // Handle computeBuckets.*
  if (rawKey.startsWith('computeBuckets.') || rawKey.startsWith('compute_b_')) {
    const clean = rawKey
      .replace('computeBuckets.', '')
      .replace('compute_b_', '')
      .replace(/^le_?/, '≤ ')
      .replace(/^gt_?/, '> ');
    return { label: `Compute ${clean}`, category: 'compute' };
  }

  // Fallback: convert camelCase or snake_case to Title Case
  const label = rawKey
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[._-]/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());

  return { label, category: 'general' };
}

export function parseUsageDimensions(
  dimensions?: Record<string, unknown> | null,
): FormattedDimension[] {
  if (!dimensions || typeof dimensions !== 'object') return [];

  const rawRows: Array<{ rawKey: string; val: unknown }> = [];

  for (const [key, val] of Object.entries(dimensions)) {
    if (val == null) continue;
    if (typeof val === 'number' || typeof val === 'string' || typeof val === 'boolean') {
      rawRows.push({ rawKey: key, val });
      continue;
    }
    if (typeof val === 'object' && !Array.isArray(val)) {
      for (const [nestedKey, nestedVal] of Object.entries(val as Record<string, unknown>)) {
        if (nestedVal != null && (typeof nestedVal === 'number' || typeof nestedVal === 'string')) {
          rawRows.push({ rawKey: `${key}.${nestedKey}`, val: nestedVal });
        }
      }
    }
  }

  // Deduplicate compute buckets if both computeBuckets.* and compute_b_* are present
  const seenLabels = new Set<string>();
  const results: FormattedDimension[] = [];

  // Sort: executions first, compute buckets ascending, then other dimensions
  const sortWeight = (key: string): number => {
    if (key === 'executions') return 0;
    if (key.includes('le1s') || key.includes('le_1s')) return 1;
    if (key.includes('le10s') || key.includes('le_10s')) return 2;
    if (key.includes('le60s') || key.includes('le_60s')) return 3;
    if (key.includes('le15m') || key.includes('le_15m')) return 4;
    if (key.includes('gt15m') || key.includes('gt_15m')) return 5;
    if (key.startsWith('compute')) return 6;
    return 10;
  };

  rawRows.sort((a, b) => sortWeight(a.rawKey) - sortWeight(b.rawKey));

  for (const item of rawRows) {
    const { label, category } = formatDimensionKey(item.rawKey);
    // Prevent duplicate duplicate compute buckets if returned in two formats
    if (seenLabels.has(label)) continue;
    seenLabels.add(label);

    const num = Number(item.val);
    const isNum = Number.isFinite(num);
    const value = isNum ? formatNumber(num) : String(item.val);

    results.push({
      key: item.rawKey,
      rawKey: item.rawKey,
      label,
      value,
      numericValue: isNum ? num : 0,
      category,
    });
  }

  return results;
}

export function parseTimeSeriesData(
  series?: Record<string, Array<{ bucketStart: string; quantity: number }>> | null,
  granularity: 'hour' | 'day' = 'day',
): TimeSeriesPoint[] {
  if (!series || typeof series !== 'object') return [];

  // Map of ISO bucketStart timestamp to point
  const pointsMap = new Map<string, TimeSeriesPoint>();

  // Determine series to map
  for (const [metricKey, points] of Object.entries(series)) {
    if (!Array.isArray(points)) continue;

    for (const point of points) {
      if (!point.bucketStart) continue;
      const key = point.bucketStart;
      if (!pointsMap.has(key)) {
        const d = new Date(point.bucketStart);
        const t =
          granularity === 'hour'
            ? d.toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })
            : d.toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
              });

        pointsMap.set(key, {
          t,
          rawTime: key,
          executions: 0,
        });
      }

      const entry = pointsMap.get(key)!;
      const qty = Number(point.quantity) || 0;

      if (metricKey === 'executions' || metricKey === 'throughput' || metricKey === 'jobs') {
        entry.executions = qty;
      } else if (metricKey.includes('le_1s') || metricKey.includes('le1s')) {
        entry.computeLe1s = qty;
      } else if (metricKey.includes('le_10s') || metricKey.includes('le10s')) {
        entry.computeLe10s = qty;
      } else if (metricKey.includes('le_60s') || metricKey.includes('le60s')) {
        entry.computeLe60s = qty;
      } else if (metricKey.includes('le_15m') || metricKey.includes('le15m')) {
        entry.computeLe15m = qty;
      } else if (metricKey.includes('gt_15m') || metricKey.includes('gt15m')) {
        entry.computeGt15m = qty;
      } else if (metricKey === 'failures') {
        entry.failures = qty;
      } else {
        entry[metricKey] = qty;
      }
    }
  }

  const sortedKeys = Array.from(pointsMap.keys()).sort(
    (a, b) => new Date(a).getTime() - new Date(b).getTime(),
  );

  return sortedKeys.map((k) => pointsMap.get(k)!);
}
