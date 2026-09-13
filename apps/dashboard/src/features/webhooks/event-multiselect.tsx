'use client';

import * as React from 'react';
import { useState, useMemo } from 'react';
import {
  WEBHOOK_EVENT_DEFINITIONS,
  WEBHOOK_CATEGORIES,
  formatWebhookEventShort,
  type WebhookCategory,
  type WebhookEventDefinition,
} from '@joborc/contracts-notifications';
import { Search, Check, ChevronDown, ChevronRight, X, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

interface EventMultiSelectProps {
  selectedEvents: string[];
  onChange: (events: string[]) => void;
  disabled?: boolean;
}

export function EventMultiSelect({
  selectedEvents,
  onChange,
  disabled = false,
}: EventMultiSelectProps) {
  const [search, setSearch] = useState('');
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({
    Jobs: true,
    Queues: true,
    Schedules: false,
    Billing: false,
    Identity: false,
    Notifications: false,
  });

  const selectedSet = useMemo(() => new Set(selectedEvents), [selectedEvents]);
  const isWildcardAll = selectedSet.has('*');

  // Filter definitions based on search query
  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return WEBHOOK_EVENT_DEFINITIONS;
    return WEBHOOK_EVENT_DEFINITIONS.filter(
      (ev: WebhookEventDefinition) =>
        ev.id.toLowerCase().includes(q) ||
        ev.name.toLowerCase().includes(q) ||
        ev.category.toLowerCase().includes(q) ||
        ev.description.toLowerCase().includes(q)
    );
  }, [search]);

  // Group filtered definitions by category
  const eventsByCategory = useMemo(() => {
    const map: Record<WebhookCategory, WebhookEventDefinition[]> = {
      Jobs: [],
      Queues: [],
      Schedules: [],
      Billing: [],
      Identity: [],
      Notifications: [],
    };

    for (const ev of filteredEvents) {
      map[ev.category].push(ev);
    }
    return map;
  }, [filteredEvents]);

  const toggleEvent = (id: string) => {
    if (disabled) return;
    if (isWildcardAll) {
      // If currently all, unchecking one means selecting all except this one
      const allIds = WEBHOOK_EVENT_DEFINITIONS.map((d: WebhookEventDefinition) => d.id).filter(
        (i: string) => i !== id
      );
      onChange(allIds);
      return;
    }

    if (selectedSet.has(id)) {
      onChange(selectedEvents.filter((e) => e !== id));
    } else {
      onChange([...selectedEvents, id]);
    }
  };

  const toggleCategory = (category: WebhookCategory) => {
    if (disabled) return;
    const catEvents = WEBHOOK_EVENT_DEFINITIONS.filter(
      (d: WebhookEventDefinition) => d.category === category
    ).map((d: WebhookEventDefinition) => d.id);
    const allSelected = catEvents.every((id: string) => selectedSet.has(id) || isWildcardAll);

    if (isWildcardAll) {
      // Unselect this category from all
      const remaining = WEBHOOK_EVENT_DEFINITIONS.filter(
        (d: WebhookEventDefinition) => d.category !== category
      ).map((d: WebhookEventDefinition) => d.id);
      onChange(remaining);
      return;
    }

    if (allSelected) {
      onChange(selectedEvents.filter((id) => !catEvents.includes(id)));
    } else {
      const next = Array.from(new Set([...selectedEvents, ...catEvents]));
      onChange(next);
    }
  };

  const selectAll = () => {
    onChange(['*']);
  };

  const clearAll = () => {
    onChange([]);
  };

  const toggleExpand = (category: string) => {
    setExpandedCategories((prev) => ({
      ...prev,
      [category]: !prev[category],
    }));
  };

  const totalPossible = WEBHOOK_EVENT_DEFINITIONS.length;
  const effectiveSelectedCount = isWildcardAll ? totalPossible : selectedEvents.length;

  return (
    <div className="space-y-3 rounded-lg border border-border bg-surface p-3 text-xs">
      {/* Search and Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-fg-muted" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            disabled={disabled}
            placeholder="Search events (e.g. job.failed, billing)..."
            className="h-8 w-full rounded-md border border-border bg-surface-elevated pl-8 pr-3 text-xs text-fg placeholder:text-fg-muted focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand disabled:opacity-50"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-2 top-2 text-fg-muted hover:text-fg"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={selectAll}
            disabled={disabled || isWildcardAll}
            className="h-7 px-2 text-[11px] text-fg-muted hover:text-fg"
          >
            Select all ({totalPossible})
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={clearAll}
            disabled={disabled || effectiveSelectedCount === 0}
            className="h-7 px-2 text-[11px] text-fg-muted hover:text-danger"
          >
            Clear all
          </Button>
        </div>
      </div>

      {/* Selection summary pills */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-border/60 pb-2.5 pt-0.5">
        <span className="font-medium text-fg-muted text-[11px]">
          {effectiveSelectedCount === 0
            ? 'No events selected'
            : isWildcardAll
              ? 'All events subscribed (*)'
              : `${effectiveSelectedCount} event${effectiveSelectedCount > 1 ? 's' : ''} selected:`}
        </span>

        {isWildcardAll ? (
          <span className="inline-flex items-center gap-1 rounded bg-brand/10 border border-brand/30 px-1.5 py-0.5 font-mono text-[10px] text-brand">
            <Sparkles className="h-2.5 w-2.5" />
            All integration events
          </span>
        ) : (
          selectedEvents.slice(0, 4).map((eventId) => (
            <span
              key={eventId}
              className="inline-flex items-center gap-1 rounded border border-border bg-surface-elevated px-1.5 py-0.5 font-mono text-[10px] text-fg"
            >
              {formatWebhookEventShort(eventId)}
              {!disabled && (
                <button
                  type="button"
                  onClick={() => toggleEvent(eventId)}
                  className="text-fg-muted hover:text-danger"
                >
                  <X className="h-2.5 w-2.5" />
                </button>
              )}
            </span>
          ))
        )}

        {!isWildcardAll && selectedEvents.length > 4 && (
          <span className="rounded bg-surface-elevated px-1.5 py-0.5 text-[10px] text-fg-muted">
            +{selectedEvents.length - 4} more
          </span>
        )}
      </div>

      {/* Categorized List */}
      <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
        {WEBHOOK_CATEGORIES.map((category: WebhookCategory) => {
          const events = eventsByCategory[category];
          if (!events || events.length === 0) return null;

          const catIds = WEBHOOK_EVENT_DEFINITIONS.filter(
            (d: WebhookEventDefinition) => d.category === category
          ).map((d: WebhookEventDefinition) => d.id);
          const isCategoryFullySelected = isWildcardAll || catIds.every((id: string) => selectedSet.has(id));
          const isCategoryPartiallySelected =
            !isCategoryFullySelected && catIds.some((id: string) => selectedSet.has(id));
          const isExpanded = expandedCategories[category] || Boolean(search);

          return (
            <div key={category} className="rounded-md border border-border/70 bg-surface-elevated/40">
              {/* Category Header */}
              <div className="flex items-center justify-between px-2.5 py-1.5 bg-surface-elevated/70">
                <button
                  type="button"
                  onClick={() => toggleExpand(category)}
                  className="flex items-center gap-1.5 text-left font-semibold text-fg hover:text-brand"
                >
                  {isExpanded ? (
                    <ChevronDown className="h-3 w-3 text-fg-muted" />
                  ) : (
                    <ChevronRight className="h-3 w-3 text-fg-muted" />
                  )}
                  <span>{category}</span>
                  <span className="text-[10px] font-normal text-fg-muted">
                    ({events.length})
                  </span>
                </button>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => toggleCategory(category)}
                  disabled={disabled}
                  className="h-6 px-1.5 text-[10px] text-fg-muted hover:text-fg"
                >
                  {isCategoryFullySelected ? 'Deselect category' : 'Select category'}
                </Button>
              </div>

              {/* Event Items */}
              {isExpanded && (
                <div className="divide-y divide-border/40 p-1">
                  {events.map((ev: WebhookEventDefinition) => {
                    const isSelected = isWildcardAll || selectedSet.has(ev.id);
                    return (
                      <div
                        key={ev.id}
                        onClick={() => toggleEvent(ev.id)}
                        className={cn(
                          'flex cursor-pointer items-start justify-between gap-2 rounded px-2 py-1.5 transition-colors hover:bg-surface-elevated',
                          isSelected && 'bg-surface-elevated/90'
                        )}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-fg">{ev.name}</span>
                            <span className="font-mono text-[10px] text-fg-muted">
                              {ev.id}
                            </span>
                          </div>
                          <p className="text-[11px] text-fg-muted leading-tight mt-0.5">
                            {ev.description}
                          </p>
                        </div>

                        <div
                          className={cn(
                            'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors',
                            isSelected
                              ? 'border-brand bg-brand text-brand-fg'
                              : 'border-border bg-surface'
                          )}
                        >
                          {isSelected && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
