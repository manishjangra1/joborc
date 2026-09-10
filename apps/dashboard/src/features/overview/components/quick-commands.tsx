'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  FileText,
  GitFork,
  KeyRound,
  Layers,
  Plus,
  RotateCcw,
  Server,
  Terminal,
  Zap,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const commands = [
  {
    label: 'New Queue',
    shortcut: 'N Q',
    description: 'Create partition or prioritized FIFO queue',
    icon: Layers,
    href: '/app/queues',
    tone: 'brand',
  },
  {
    label: 'Create Workflow',
    shortcut: 'N W',
    description: 'Design multi-step DAG orchestrations',
    icon: GitFork,
    href: '/app/workflows',
    tone: 'default',
  },
  {
    label: 'Deploy Worker',
    shortcut: 'D W',
    description: 'Scale background nodes & concurrency',
    icon: Server,
    href: '/app/workers',
    tone: 'default',
  },
  {
    label: 'Generate API Key',
    shortcut: 'G K',
    description: 'Issue scoped tokens for SDK & CI/CD',
    icon: KeyRound,
    href: '/app/settings/api-keys',
    tone: 'default',
  },
  {
    label: 'Replay Failed Jobs',
    shortcut: 'R J',
    description: 'Re-enqueue dead letter queue items',
    icon: RotateCcw,
    href: '/app/jobs?status=failed',
    tone: 'warning',
  },
  {
    label: 'Live Stream Logs',
    shortcut: 'O L',
    description: 'Inspect stdout & error stack traces',
    icon: FileText,
    href: '/app/logs',
    tone: 'default',
  },
];

export function QuickCommands() {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-fg-muted">
          Operational Quick Commands
        </h3>
        <span className="text-[11px] font-mono text-fg-muted">Press ⌘K for Command Palette</span>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        {commands.map((cmd) => {
          const Icon = cmd.icon;
          return (
            <Link
              key={cmd.label}
              href={cmd.href}
              className="group flex flex-col justify-between rounded-lg border border-border bg-surface p-3 transition-all hover:border-border-strong hover:bg-surface-elevated/60 shadow-card hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-1.5">
                <span
                  className={cn(
                    'flex h-7 w-7 items-center justify-center rounded-md border',
                    cmd.tone === 'brand'
                      ? 'bg-brand/20 text-fg border-brand/40'
                      : cmd.tone === 'warning'
                        ? 'bg-warning/10 text-warning border-warning/30'
                        : 'bg-surface-elevated text-fg-secondary border-border',
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                </span>

                <span className="rounded bg-surface-elevated px-1 py-0.5 text-[9px] font-mono font-medium text-fg-muted border border-border">
                  {cmd.shortcut}
                </span>
              </div>

              <div className="mt-2.5">
                <p className="font-mono text-xs font-semibold text-fg group-hover:text-fg">
                  {cmd.label}
                </p>
                <p className="mt-0.5 text-[10px] text-fg-muted truncate">
                  {cmd.description}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
