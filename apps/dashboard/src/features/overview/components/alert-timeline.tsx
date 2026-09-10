'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  AlertTriangle,
  Bell,
  Check,
  ChevronDown,
  ChevronRight,
  Info,
  Layers,
  Radio,
  Server,
  ShieldAlert,
  SlidersHorizontal,
  VolumeX,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatRelativeTime } from '@/lib/format';
import type { AlertCategory, AlertItem } from '@/types/models';
import { cn } from '@/lib/utils';

interface AlertTimelineProps {
  initialAlerts?: AlertItem[];
}

const categories: { id: 'all' | AlertCategory; label: string }[] = [
  { id: 'all', label: 'All Incidents' },
  { id: 'queue', label: 'Queue' },
  { id: 'worker', label: 'Worker' },
  { id: 'scheduler', label: 'Scheduler' },
  { id: 'api', label: 'API' },
  { id: 'infrastructure', label: 'Infra' },
];

export function AlertTimeline({ initialAlerts = [] }: AlertTimelineProps) {
  const [alerts, setAlerts] = React.useState<AlertItem[]>(initialAlerts || []);
  const [activeCategory, setActiveCategory] = React.useState<'all' | AlertCategory>('all');
  const [expandedId, setExpandedId] = React.useState<string | null>(initialAlerts?.[0]?.id ?? null);

  const handleAcknowledge = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setAlerts((prev) =>
      prev.map((a) => (a.id === id ? { ...a, acknowledged: !a.acknowledged } : a)),
    );
  };

  const filtered = alerts.filter(
    (a) => activeCategory === 'all' || a.category === activeCategory,
  );

  return (
    <div className="rounded-xl border border-border bg-surface shadow-card overflow-hidden">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="flex items-center gap-2">
          <Bell className="h-4 w-4 text-fg-secondary" />
          <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-fg">
            Active Alerts &amp; Incident Timeline
          </h3>
          <span className="rounded bg-danger/10 px-1.5 py-0.5 text-[10px] font-mono font-bold text-danger border border-danger/20">
            {alerts.filter((a) => a.severity === 'danger' && !a.acknowledged).length} unhandled
          </span>
        </div>

        {/* Filter Categories */}
        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-border bg-surface-elevated p-0.5 text-xs font-mono">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.id)}
              className={cn(
                'rounded px-2.5 py-1 transition-colors',
                activeCategory === cat.id
                  ? 'bg-surface font-semibold text-fg shadow-card'
                  : 'text-fg-secondary hover:text-fg',
              )}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Timeline Stream */}
      <div className="divide-y divide-border/60">
        {filtered.map((alert) => {
          const isExpanded = expandedId === alert.id;
          const isCritical = alert.severity === 'danger';
          const isWarning = alert.severity === 'warning';

          return (
            <div
              key={alert.id}
              onClick={() => setExpandedId(isExpanded ? null : alert.id)}
              className={cn(
                'group cursor-pointer p-4 transition-colors hover:bg-surface-elevated/70 sm:px-5',
                isExpanded && 'bg-surface-elevated/40',
                alert.acknowledged && 'opacity-60',
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  {/* Timeline indicator node */}
                  <div className="mt-0.5 flex shrink-0 items-center justify-center">
                    {isCritical ? (
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-danger/15 text-danger ring-4 ring-danger/10">
                        <AlertCircle className="h-3.5 w-3.5" />
                      </span>
                    ) : isWarning ? (
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-warning/15 text-warning ring-4 ring-warning/10">
                        <AlertTriangle className="h-3.5 w-3.5" />
                      </span>
                    ) : (
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-info/15 text-info ring-4 ring-info/10">
                        <Info className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </div>

                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant={
                          isCritical
                            ? 'danger'
                            : isWarning
                              ? 'warning'
                              : 'info'
                        }
                        className="text-[10px] uppercase font-mono"
                      >
                        {alert.severity}
                      </Badge>

                      {alert.category && (
                        <span className="rounded bg-surface-elevated px-1.5 py-0.5 text-[10px] font-mono text-fg-secondary border border-border">
                          {alert.category}
                        </span>
                      )}

                      <span className="font-semibold text-xs text-fg">
                        {alert.title}
                      </span>
                    </div>

                    <p className="text-xs text-fg-secondary leading-relaxed">
                      {alert.message}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <span className="text-[11px] font-mono text-fg-muted" suppressHydrationWarning>
                    {formatRelativeTime(alert.createdAt)}
                  </span>
                  <ChevronDown
                    className={cn(
                      'h-4 w-4 text-fg-muted transition-transform',
                      isExpanded && 'rotate-180 text-fg',
                    )}
                  />
                </div>
              </div>

              {/* Expanded Root Cause & Action Bar */}
              {isExpanded && (
                <div className="mt-3.5 rounded-lg border border-border bg-surface p-3.5 ml-8 space-y-3 font-mono text-xs">
                  {alert.rootCause && (
                    <div>
                      <p className="text-[11px] font-semibold text-fg uppercase tracking-wider mb-1">
                        Root Cause Diagnostics
                      </p>
                      <p className="text-fg-secondary bg-surface-elevated p-2 rounded border border-border text-[11px]">
                        {alert.rootCause}
                      </p>
                    </div>
                  )}

                  {alert.affectedResource && (
                    <div className="flex items-center gap-2 text-[11px] text-fg-muted">
                      <span>Affected Resource:</span>
                      <code className="text-fg bg-surface-elevated px-1.5 py-0.5 rounded border border-border">
                        {alert.affectedResource}
                      </code>
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-1 border-t border-border">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={(e) => handleAcknowledge(alert.id, e)}
                      className="h-7 text-xs gap-1.5"
                    >
                      <Check className="h-3 w-3 text-success" />
                      {alert.acknowledged ? 'Mark Unacknowledged' : 'Acknowledge Alert'}
                    </Button>

                    <Link
                      href="/app/alerts"
                      className="text-xs text-fg-secondary hover:text-fg font-sans flex items-center gap-1"
                    >
                      Open in Incident Center <ChevronRight className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
