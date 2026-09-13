'use client';

import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { MetricPoint } from '@/types/models';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface ThroughputChartProps {
  data: MetricPoint[];
  title?: string;
}

/** Recharts palette: brand (throughput) + semantic danger for failures. */
export function ThroughputChart({
  data,
  title = 'Throughput',
}: ThroughputChartProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="h-72 pt-2">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="throughputFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--joborc-color-brand)" stopOpacity={0.28} />
                <stop offset="100%" stopColor="var(--joborc-color-brand)" stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="failureFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--joborc-color-danger)" stopOpacity={0.35} />
                <stop offset="100%" stopColor="var(--joborc-color-danger)" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="var(--joborc-color-border)" strokeDasharray="3 3" />
            <XAxis
              dataKey="t"
              tick={{ fill: 'var(--joborc-color-fg-muted)', fontSize: 12 }}
              axisLine={{ stroke: 'var(--joborc-color-border)' }}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: 'var(--joborc-color-fg-muted)', fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              contentStyle={{
                background: 'var(--joborc-color-surface)',
                border: '1px solid var(--joborc-color-border)',
                borderRadius: 8,
              }}
            />
            <Legend />
            <Area
              type="monotone"
              dataKey="throughput"
              name="Jobs/min"
              stroke="var(--joborc-color-brand)"
              fill="url(#throughputFill)"
              strokeWidth={2}
            />
            <Area
              type="monotone"
              dataKey="failures"
              name="Failures"
              stroke="var(--joborc-color-danger)"
              fill="url(#failureFill)"
              strokeWidth={2}
            />
          </AreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
