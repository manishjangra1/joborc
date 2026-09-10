'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowUpDown,
  CheckCircle2,
  ChevronRight,
  Filter,
  MoreHorizontal,
  Pause,
  Play,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { QueueHealthBadge } from '@/components/ui/status-badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatDurationMs, formatNumber } from '@/lib/format';
import type { Queue } from '@/types/models';
import { cn } from '@/lib/utils';

interface QueueOverviewTableProps {
  initialQueues?: Queue[];
}

export function QueueOverviewTable({ initialQueues = [] }: QueueOverviewTableProps) {
  const [queues, setQueues] = React.useState<Queue[]>(initialQueues || []);
  const [search, setSearch] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState<'all' | 'healthy' | 'degraded' | 'paused'>('all');
  const [sortField, setSortField] = React.useState<keyof Queue>('depth');
  const [sortAsc, setSortAsc] = React.useState(false);

  const togglePauseQueue = (queueName: string) => {
    setQueues((prev) =>
      prev.map((q) => {
        if (q.name === queueName) {
          const newPaused = !q.paused;
          return {
            ...q,
            paused: newPaused,
            health: newPaused ? 'paused' : q.failed > 0 ? 'degraded' : 'healthy',
          };
        }
        return q;
      }),
    );
  };

  const filtered = queues
    .filter((q) => {
      const matchesSearch =
        q.name.toLowerCase().includes(search.toLowerCase()) ||
        (q.description && q.description.toLowerCase().includes(search.toLowerCase()));
      const matchesStatus =
        statusFilter === 'all'
          ? true
          : statusFilter === 'paused'
            ? q.paused
            : q.health === statusFilter;
      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      const valA = a[sortField] ?? 0;
      const valB = b[sortField] ?? 0;
      if (typeof valA === 'string' && typeof valB === 'string') {
        return sortAsc ? valA.localeCompare(valB) : valB.localeCompare(valA);
      }
      return sortAsc ? Number(valA) - Number(valB) : Number(valB) - Number(valA);
    });

  const handleSort = (field: keyof Queue) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(false);
    }
  };

  return (
    <div className="rounded-xl border border-border bg-surface shadow-card overflow-hidden">
      {/* Header & Controls */}
      <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div>
          <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-fg">
            Active Queue Infrastructure
          </h3>
          <p className="text-xs text-fg-muted mt-0.5">
            Real-time queue depth, concurrency, retry queues, and worker allocations
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Status Filter Tabs */}
          <div className="flex items-center rounded-lg border border-border bg-surface-elevated p-0.5 text-xs font-mono">
            {(['all', 'healthy', 'degraded', 'paused'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={cn(
                  'rounded px-2.5 py-1 capitalize transition-colors',
                  statusFilter === tab
                    ? 'bg-surface font-semibold text-fg shadow-card'
                    : 'text-fg-secondary hover:text-fg',
                )}
              >
                {tab}
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-fg-muted" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search queue…"
              className="h-8 w-32 sm:w-44 rounded-md border border-border bg-surface-elevated pl-8 pr-2.5 text-xs text-fg placeholder:text-fg-muted focus:border-brand focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Table */}
      <Table>
        <TableHeader>
          <TableRow className="bg-surface-elevated/40">
            <TableHead className="w-[180px]">
              <button
                type="button"
                onClick={() => handleSort('name')}
                className="flex items-center gap-1 hover:text-fg"
              >
                Queue <ArrowUpDown className="h-3 w-3" />
              </button>
            </TableHead>
            <TableHead>Health</TableHead>
            <TableHead className="text-right">
              <button
                type="button"
                onClick={() => handleSort('depth')}
                className="ml-auto flex items-center gap-1 hover:text-fg"
              >
                Pending <ArrowUpDown className="h-3 w-3" />
              </button>
            </TableHead>
            <TableHead className="text-right">Running</TableHead>
            <TableHead className="text-right">Delayed</TableHead>
            <TableHead className="text-right">Retrying</TableHead>
            <TableHead className="text-right">Failed</TableHead>
            <TableHead className="text-right">Workers</TableHead>
            <TableHead className="text-right">Avg Runtime</TableHead>
            <TableHead className="text-right">Throughput</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filtered.map((queue) => (
            <TableRow key={queue.name} className="group font-mono text-xs">
              <TableCell className="font-semibold text-fg">
                <Link
                  href={`/app/queues/${queue.name}`}
                  className="hover:underline flex flex-col"
                >
                  <span className="font-mono">{queue.name}</span>
                  {queue.description && (
                    <span className="text-[11px] font-normal text-fg-muted font-sans truncate max-w-[200px]">
                      {queue.description}
                    </span>
                  )}
                </Link>
              </TableCell>

              <TableCell>
                <QueueHealthBadge health={queue.health} />
              </TableCell>

              <TableCell className="text-right font-bold text-fg">
                {formatNumber(queue.depth)}
              </TableCell>

              <TableCell className="text-right text-fg">
                {queue.processing > 0 ? (
                  <span className="text-info font-medium">{queue.processing}</span>
                ) : (
                  '0'
                )}
              </TableCell>

              <TableCell className="text-right text-fg-muted">
                {queue.delayed ?? 0}
              </TableCell>

              <TableCell className="text-right">
                {(queue.retrying ?? 0) > 0 ? (
                  <span className="text-warning font-medium">{queue.retrying}</span>
                ) : (
                  <span className="text-fg-muted">0</span>
                )}
              </TableCell>

              <TableCell className="text-right">
                {queue.failed > 0 ? (
                  <span className="rounded bg-danger/10 px-1.5 py-0.5 font-bold text-danger">
                    {queue.failed}
                  </span>
                ) : (
                  <span className="text-fg-muted">0</span>
                )}
              </TableCell>

              <TableCell className="text-right text-fg-secondary">
                {queue.workersCount ?? 12}
              </TableCell>

              <TableCell className="text-right text-fg">
                {formatDurationMs(queue.avgRuntimeMs ?? 420)}
              </TableCell>

              <TableCell className="text-right font-semibold text-fg">
                {formatNumber(queue.throughputPerMin)}/m
              </TableCell>

              <TableCell className="text-right">
                <div className="flex items-center justify-end gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => togglePauseQueue(queue.name)}
                    className="h-7 w-7 text-fg-muted hover:text-fg"
                    title={queue.paused ? 'Resume Queue' : 'Pause Queue'}
                  >
                    {queue.paused ? (
                      <Play className="h-3.5 w-3.5 text-success" />
                    ) : (
                      <Pause className="h-3.5 w-3.5" />
                    )}
                  </Button>
                  <Link
                    href={`/app/queues/${queue.name}`}
                    className="flex h-7 w-7 items-center justify-center rounded text-fg-muted hover:text-fg hover:bg-surface-elevated transition-colors"
                    title="Inspect Queue"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
