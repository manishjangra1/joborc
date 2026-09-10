'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  Activity,
  ChevronDown,
  Globe,
  KeyRound,
  Layers,
  Plus,
  Radio,
  RefreshCw,
  RotateCcw,
  Search,
} from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { cn } from '@/lib/utils';
import { getMockSession } from '@/lib/session';

interface OperationalHeaderProps {
  onRefresh?: () => void;
  onOpenReplay?: () => void;
  isRefreshing?: boolean;
}

export function OperationalHeader({
  onRefresh,
  onOpenReplay,
  isRefreshing,
}: OperationalHeaderProps) {
  const session = getMockSession();
  const [selectedEnv, setSelectedEnv] = React.useState<'production' | 'staging' | 'development'>('production');
  const [selectedRegion, setSelectedRegion] = React.useState('us-east-1');
  const [envOpen, setEnvOpen] = React.useState(false);
  const [regionOpen, setRegionOpen] = React.useState(false);

  return (
    <div className="flex flex-col gap-4 border-b border-border bg-surface px-4 py-3 sm:px-6">
      {/* Top Breadcrumb & Operational Context Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          {/* Environment Switcher */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setEnvOpen(!envOpen);
                setRegionOpen(false);
              }}
              className="flex items-center gap-2 rounded-md border border-border bg-surface-elevated px-2.5 py-1 text-xs font-medium text-fg transition-colors hover:bg-surface hover:border-border-strong"
            >
              <span className="h-2 w-2 rounded-full bg-success" />
              <span className="font-semibold capitalize">{selectedEnv}</span>
              <ChevronDown className="h-3 w-3 text-fg-muted" />
            </button>

            {envOpen && (
              <div className="absolute left-0 top-full z-50 mt-1.5 w-44 rounded-lg border border-border bg-surface p-1 shadow-lg">
                {(['production', 'staging', 'development'] as const).map((env) => (
                  <button
                    key={env}
                    type="button"
                    onClick={() => {
                      setSelectedEnv(env);
                      setEnvOpen(false);
                    }}
                    className={cn(
                      'flex w-full items-center justify-between rounded px-2.5 py-1.5 text-xs capitalize transition-colors',
                      selectedEnv === env
                        ? 'bg-surface-elevated font-semibold text-fg'
                        : 'text-fg-secondary hover:bg-surface-elevated hover:text-fg',
                    )}
                  >
                    <span>{env}</span>
                    {selectedEnv === env && <span className="h-1.5 w-1.5 rounded-full bg-brand" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Region Switcher */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setRegionOpen(!regionOpen);
                setEnvOpen(false);
              }}
              className="flex items-center gap-1.5 rounded-md border border-border bg-surface-elevated px-2.5 py-1 text-xs font-mono font-medium text-fg-secondary transition-colors hover:text-fg hover:border-border-strong"
            >
              <Globe className="h-3.5 w-3.5 text-fg-muted" />
              <span>{selectedRegion}</span>
              <ChevronDown className="h-3 w-3 text-fg-muted" />
            </button>

            {regionOpen && (
              <div className="absolute left-0 top-full z-50 mt-1.5 w-48 rounded-lg border border-border bg-surface p-1 shadow-lg">
                {[
                  { id: 'us-east-1', label: 'us-east-1 (N. Virginia)' },
                  { id: 'us-west-2', label: 'us-west-2 (Oregon)' },
                  { id: 'eu-west-1', label: 'eu-west-1 (Dublin)' },
                ].map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => {
                      setSelectedRegion(r.id);
                      setRegionOpen(false);
                    }}
                    className={cn(
                      'flex w-full items-center justify-between rounded px-2.5 py-1.5 text-xs transition-colors',
                      selectedRegion === r.id
                        ? 'bg-surface-elevated font-semibold text-fg font-mono'
                        : 'text-fg-secondary hover:bg-surface-elevated hover:text-fg font-mono',
                    )}
                  >
                    <span>{r.label}</span>
                    {selectedRegion === r.id && <span className="h-1.5 w-1.5 rounded-full bg-brand" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Realtime Stream Heartbeat Status */}
          <div className="flex items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 py-1 text-xs text-fg-secondary">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-success" />
            </span>
            <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-fg">
              Realtime 1s
            </span>
          </div>

          <Badge variant="muted" className="hidden sm:inline-flex text-[11px]">
            v2.4.1 (8f31b2c)
          </Badge>
        </div>

        {/* Operational Quick Actions */}
        <div className="flex items-center gap-2">
          <ThemeToggle className="h-8 w-8" />

          <Button
            variant="outline"
            size="sm"
            onClick={onRefresh}
            className="h-8 gap-1.5 text-xs text-fg-secondary hover:text-fg"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', isRefreshing && 'animate-spin')} />
            <span className="hidden md:inline">Sync</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={onOpenReplay}
            className="h-8 gap-1.5 text-xs text-fg-secondary hover:text-fg"
          >
            <RotateCcw className="h-3.5 w-3.5 text-warning" />
            <span className="hidden sm:inline">Replay DLQ</span>
          </Button>

          <Link
            href="/app/settings/api-keys"
            className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }), 'h-8 text-xs gap-1.5')}
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span className="hidden md:inline">API Keys</span>
          </Link>

          <Link
            href="/app/queues"
            className={cn(buttonVariants({ variant: 'accent', size: 'sm' }), 'h-8 text-xs gap-1.5 font-medium')}
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Queue</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
