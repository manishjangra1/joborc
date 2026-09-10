'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Calendar,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Copy,
  Radio,
  ShieldCheck,
  Terminal,
  UserCheck,
  Users,
  Zap,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatRelativeTime } from '@/lib/format';
import type { AlertItem, Schedule } from '@/types/models';
import { cn } from '@/lib/utils';

interface OperationsSidebarProps {
  alerts?: AlertItem[];
  schedules?: Schedule[];
}

export function OperationsSidebar({
  alerts = [],
  schedules = [],
}: OperationsSidebarProps) {
  const [copiedCli, setCopiedCli] = React.useState(false);

  const handleCopyCli = () => {
    navigator.clipboard?.writeText('npx @jobinn/cli status --prod');
    setCopiedCli(true);
    setTimeout(() => setCopiedCli(false), 2000);
  };

  const activeIncidents = alerts.filter((a) => a.severity === 'danger');

  return (
    <div className="space-y-4">
      {/* 1. System Health Status Tile */}
      <div className="rounded-xl border border-border bg-surface p-4 shadow-card space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-success" />
            </span>
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-fg">
              Global Platform
            </span>
          </div>
          <Badge variant="success" className="text-[10px] font-mono">
            99.98% Uptime
          </Badge>
        </div>

        <div className="rounded-lg border border-border bg-surface-elevated p-2.5 font-mono text-xs space-y-1.5">
          <div className="flex justify-between text-fg-secondary">
            <span>Primary Ingest:</span>
            <span className="text-success font-semibold">Operational</span>
          </div>
          <div className="flex justify-between text-fg-secondary">
            <span>Redis State Cluster:</span>
            <span className="text-success font-semibold">0ms lag</span>
          </div>
          <div className="flex justify-between text-fg-secondary">
            <span>Postgres Ledger:</span>
            <span className="text-success font-semibold">Healthy</span>
          </div>
        </div>
      </div>

      {/* 2. Upcoming Schedules / Cron Triggers */}
      <div className="rounded-xl border border-border bg-surface p-4 shadow-card space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-fg-secondary" />
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-fg">
              Upcoming Schedules
            </span>
          </div>
          <Link
            href="/app/schedules"
            className="text-[11px] font-mono text-fg-muted hover:text-fg flex items-center gap-0.5"
          >
            All <ChevronRight className="h-3 w-3" />
          </Link>
        </div>

        <div className="divide-y divide-border/60">
          {schedules.map((sch) => (
            <div key={sch.id} className="py-2.5 first:pt-0 last:pb-0 font-mono text-xs space-y-1">
              <div className="flex items-center justify-between">
                <p className="font-semibold text-fg truncate max-w-[150px]">
                  {sch.name}
                </p>
                <code className="text-[10px] text-fg-muted bg-surface-elevated px-1 rounded border border-border">
                  {sch.cron}
                </code>
              </div>
              <div className="flex items-center justify-between text-[11px] text-fg-secondary">
                <span className="text-fg-muted">Queue: {sch.queue}</span>
                <span className="text-brand font-medium">in ~12m</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Team On-Call Presence */}
      <div className="rounded-xl border border-border bg-surface p-4 shadow-card space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-fg-secondary" />
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-fg">
              On-Call Engineers
            </span>
          </div>
          <span className="text-[10px] font-mono text-success font-semibold flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-success" /> Live
          </span>
        </div>

        <div className="space-y-2 font-mono text-xs">
          <div className="flex items-center justify-between rounded-lg border border-border bg-surface-elevated p-2">
            <div className="flex items-center gap-2">
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-fg text-[11px] font-bold text-surface">
                M
              </div>
              <div>
                <p className="font-semibold text-fg">Manish M.</p>
                <p className="text-[10px] text-fg-muted">Primary Responder</p>
              </div>
            </div>
            <Badge variant="brand" className="text-[10px]">
              On-Duty
            </Badge>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-border bg-surface-elevated p-2">
            <div className="flex items-center gap-2">
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-surface text-[11px] font-bold text-fg border border-border">
                S
              </div>
              <div>
                <p className="font-semibold text-fg">Sarah K.</p>
                <p className="text-[10px] text-fg-muted">Secondary Escalation</p>
              </div>
            </div>
            <span className="text-[10px] text-fg-muted font-mono">Standby</span>
          </div>
        </div>
      </div>

      {/* 4. Quick CLI Snippet */}
      <div className="rounded-xl border border-border bg-surface p-4 shadow-card space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-fg-secondary">
            <Terminal className="h-3.5 w-3.5" />
            <span className="font-mono text-xs font-semibold uppercase tracking-wider">
              CLI Telemetry
            </span>
          </div>
          <button
            type="button"
            onClick={handleCopyCli}
            className="flex items-center gap-1 text-[11px] font-mono text-fg-muted hover:text-fg transition-colors"
          >
            {copiedCli ? <Check className="h-3 w-3 text-success" /> : <Copy className="h-3 w-3" />}
            <span>{copiedCli ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
        <div className="rounded bg-surface-elevated p-2 font-mono text-[11px] text-fg border border-border">
          <code>$ npx @jobinn/cli status --prod</code>
        </div>
      </div>
    </div>
  );
}
