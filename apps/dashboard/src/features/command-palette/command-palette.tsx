'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Dialog } from '@joborc/ui';
import { Search } from 'lucide-react';
import { buildCommandRegistry, type CommandEntry } from './command-registry';
import { useActorPermissions } from '@/features/navigation/use-actor-permissions';
import { useFeatureFlags } from '@/components/providers/feature-flags-provider';
import { cn } from '@/lib/utils';

export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState('');
  const [activeIndex, setActiveIndex] = React.useState(0);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const permissions = useActorPermissions();
  const featureFlags = useFeatureFlags();
  const commands = React.useMemo(
    () => buildCommandRegistry(permissions, featureFlags),
    [permissions, featureFlags],
  );

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter(
      (c) =>
        c.label.toLowerCase().includes(q) ||
        c.href.toLowerCase().includes(q) ||
        (c.keywords?.toLowerCase().includes(q) ?? false),
    );
  }, [commands, query]);

  React.useEffect(() => {
    setActiveIndex(0);
  }, [query, open]);

  React.useEffect(() => {
    if (open) {
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const runCommand = (entry: CommandEntry) => {
    setOpen(false);
    setQuery('');
    router.push(entry.href);
  };

  const onListKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, Math.max(filtered.length - 1, 0)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' && filtered[activeIndex]) {
      e.preventDefault();
      runCommand(filtered[activeIndex]!);
    }
  };

  return (
    <Dialog open={open} onClose={() => setOpen(false)} title="Command palette">
      <div className="space-y-3" onKeyDown={onListKeyDown}>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-muted" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search pages…"
            className="w-full rounded-md border border-border bg-bg py-2 pl-9 pr-3 text-sm text-fg outline-none ring-offset-bg focus-visible:ring-2 focus-visible:ring-ring"
            aria-controls="command-palette-list"
            aria-activedescendant={
              filtered[activeIndex] ? `command-option-${filtered[activeIndex]!.id}` : undefined
            }
            autoComplete="off"
          />
        </div>
        <ul
          id="command-palette-list"
          role="listbox"
          aria-label="Commands"
          className="max-h-72 overflow-y-auto rounded-md border border-border"
        >
          {filtered.length === 0 ? (
            <li className="px-3 py-6 text-center text-sm text-fg-muted">No matching pages</li>
          ) : (
            filtered.map((entry, index) => (
              <li key={entry.id} role="option" id={`command-option-${entry.id}`} aria-selected={index === activeIndex}>
                <button
                  type="button"
                  className={cn(
                    'flex w-full flex-col items-start gap-0.5 px-3 py-2 text-left text-sm transition-colors',
                    index === activeIndex ? 'bg-surface-hover text-fg' : 'text-fg-secondary hover:bg-surface-hover',
                  )}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => runCommand(entry)}
                >
                  <span className="font-medium">{entry.label}</span>
                  <span className="text-xs text-fg-muted">{entry.group}</span>
                </button>
              </li>
            ))
          )}
        </ul>
        <p className="text-xs text-fg-muted">
          <kbd className="rounded border border-border px-1">↑</kbd>{' '}
          <kbd className="rounded border border-border px-1">↓</kbd> navigate ·{' '}
          <kbd className="rounded border border-border px-1">Enter</kbd> open ·{' '}
          <kbd className="rounded border border-border px-1">Esc</kbd> close
        </p>
      </div>
    </Dialog>
  );
}
