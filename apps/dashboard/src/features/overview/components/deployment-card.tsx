'use client';

import * as React from 'react';
import {
  CheckCircle2,
  GitBranch,
  GitCommit,
  RotateCcw,
  Server,
  ShieldCheck,
  User,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatRelativeTime } from '@/lib/format';
import type { Deployment } from '@/types/models';
import { cn } from '@/lib/utils';

interface DeploymentCardProps {
  deployment: Deployment;
  className?: string;
}

export function DeploymentCard({ deployment, className }: DeploymentCardProps) {
  const [rollingBack, setRollingBack] = React.useState(false);
  const [isRolledBack, setIsRolledBack] = React.useState(false);

  const handleRollback = () => {
    setRollingBack(true);
    setTimeout(() => {
      setRollingBack(false);
      setIsRolledBack(true);
    }, 1500);
  };

  return (
    <div
      className={cn(
        'flex flex-col justify-between rounded-xl border border-border bg-surface p-4 shadow-card',
        className,
      )}
    >
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-success" />
            <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-fg">
              Active Fleet Deployment
            </h3>
          </div>

          <Badge variant="success" className="text-[10px] uppercase font-mono">
            {isRolledBack ? 'Rolled Back to v2.4.0' : `${deployment.version} • Live`}
          </Badge>
        </div>

        {/* Commit & Branch Details */}
        <div className="rounded-lg border border-border bg-surface-elevated p-3 space-y-2 font-mono text-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-fg font-semibold">
              <GitBranch className="h-3.5 w-3.5 text-fg-secondary" />
              <span>{deployment.branch}</span>
            </div>
            <div className="flex items-center gap-1 text-fg-secondary">
              <GitCommit className="h-3.5 w-3.5" />
              <code>{deployment.commitHash}</code>
            </div>
          </div>

          <p className="text-[11px] text-fg-secondary font-sans leading-relaxed">
            {deployment.commitMessage}
          </p>

          <div className="flex items-center justify-between pt-1 border-t border-border text-[10px] text-fg-muted">
            <span className="flex items-center gap-1">
              <User className="h-3 w-3" /> {deployment.author}
            </span>
            <span suppressHydrationWarning>Deployed {formatRelativeTime(deployment.deployedAt)}</span>
          </div>
        </div>

        {/* Worker Fleet Sync Progress */}
        <div className="space-y-1.5 font-mono text-xs">
          <div className="flex items-center justify-between text-fg-secondary text-[11px]">
            <span className="flex items-center gap-1">
              <Server className="h-3 w-3" /> Worker Fleet Sync
            </span>
            <span className="font-bold text-fg">
              {deployment.workersUpdated}/{deployment.totalWorkers} ({deployment.canaryPercentage}%)
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-surface-elevated overflow-hidden border border-border">
            <div className="h-full rounded-full bg-success w-full" />
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
        <span className="text-[11px] font-mono text-fg-muted">
          All 3 regional clusters in sync
        </span>

        <Button
          variant="outline"
          size="sm"
          onClick={handleRollback}
          disabled={rollingBack || isRolledBack}
          className="h-7 text-xs gap-1 text-danger border-danger/30 hover:bg-danger/10"
        >
          <RotateCcw className={cn('h-3 w-3', rollingBack && 'animate-spin')} />
          {rollingBack ? 'Rolling back…' : isRolledBack ? 'Rollback Complete' : 'Rollback to v2.4.0'}
        </Button>
      </div>
    </div>
  );
}
