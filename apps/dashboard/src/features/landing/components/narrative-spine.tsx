'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import { Terminal, GitFork, ShieldCheck, Activity, RotateCcw, Code2, Sparkles } from 'lucide-react';

interface NarrativeSpineProps {
  activeMilestone?: number;
}

export function NarrativeSpineNode({
  icon: Icon,
  label,
  sublabel,
  active = false,
  completed = false,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  sublabel?: string;
  active?: boolean;
  completed?: boolean;
}) {
  return (
    <div className="flex items-center gap-3 font-mono">
      <div
        className={cn(
          'relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-all duration-300',
          active
            ? 'border-brand bg-brand/15 text-brand shadow-[0_0_15px_rgba(198,93,46,0.35)] ring-2 ring-brand/30'
            : completed
              ? 'border-success/60 bg-success/10 text-success'
              : 'border-neutral-800 bg-[#0E131F] text-neutral-500 hover:border-neutral-700'
        )}
      >
        <Icon className="h-3.5 w-3.5" />
      </div>

      <div className="flex flex-col text-left">
        <span
          className={cn(
            'text-xs font-bold tracking-wider uppercase transition-colors',
            active ? 'text-brand' : 'text-neutral-400'
          )}
        >
          {label}
        </span>
        {sublabel && <span className="text-[10px] text-neutral-600">{sublabel}</span>}
      </div>
    </div>
  );
}

export function NarrativeSpineLine({
  height = 'h-24',
  pulse = false,
}: {
  height?: string;
  pulse?: boolean;
}) {
  return (
    <div className={cn('relative w-8 flex justify-center py-1 select-none', height)}>
      <div className="w-[2px] h-full bg-gradient-to-b from-neutral-800 via-neutral-700 to-neutral-800 relative overflow-hidden">
        {pulse && (
          <div className="absolute top-0 left-0 right-0 h-1/2 bg-gradient-to-b from-transparent via-brand to-transparent animate-pulse" />
        )}
      </div>
    </div>
  );
}
