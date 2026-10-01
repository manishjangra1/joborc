'use client';

import * as React from 'react';
import { useState } from 'react';
import {
  Webhook,
  KeyRound,
  RotateCw,
  Copy,
  Check,
  RotateCcw,
  Pencil,
  Power,
  Trash2,
  Calendar,
  Sparkles,
  ShieldCheck,
  ShieldAlert,
  Search,
  Eye,
  Loader2,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/status-badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { formatRelativeTime } from '@/lib/format';
import { formatWebhookEventShort, getWebhookEventById } from '@joborc/contracts-notifications';
import type { WebhookEndpoint, WebhookDelivery } from './types';
import { cn } from '@/lib/utils';

interface EndpointDetailPanelProps {
  endpoint: WebhookEndpoint;
  deliveries: WebhookDelivery[];
  isLoadingDeliveries: boolean;
  onClose: () => void;
  onEdit: (endpoint: WebhookEndpoint) => void;
  onRotateSecret: (endpoint: WebhookEndpoint) => void;
  onToggleStatus: (endpoint: WebhookEndpoint) => void;
  onDelete: (endpoint: WebhookEndpoint) => void;
  onInspectDelivery: (delivery: WebhookDelivery) => void;
  onReplayDelivery: (deliveryId: string) => void;
  isReplaying?: boolean;
}

export function EndpointDetailPanel({
  endpoint,
  deliveries,
  isLoadingDeliveries,
  onClose,
  onEdit,
  onRotateSecret,
  onToggleStatus,
  onDelete,
  onInspectDelivery,
  onReplayDelivery,
  isReplaying = false,
}: EndpointDetailPanelProps) {
  const [copied, setCopied] = useState(false);
  const [deliverySearch, setDeliverySearch] = useState('');

  const handleCopy = (text: string) => {
    void navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const isEnabled = endpoint.status === 'enabled';
  const isRotating = endpoint.graceExpiresAt && new Date(endpoint.graceExpiresAt) > new Date();
  const filters = endpoint.eventFilters || [];
  const isAllEvents = filters.length === 0 || filters.includes('*');

  const filteredDeliveries = deliveries.filter((d) => {
    if (!deliverySearch.trim()) return true;
    const q = deliverySearch.trim().toLowerCase();
    return (
      d.id.toLowerCase().includes(q) ||
      d.eventType.toLowerCase().includes(q) ||
      (d.status && d.status.toLowerCase().includes(q)) ||
      (d.httpStatus && d.httpStatus.toString().includes(q))
    );
  });

  return (
    <div className="h-full flex flex-col rounded-lg border border-border bg-surface text-fg overflow-hidden shadow-sm">
      {/* Panel Header */}
      <div className="shrink-0 flex items-center justify-between border-b border-border px-4 py-3 bg-surface-elevated/30">
        <div className="flex items-center gap-2.5 min-w-0 pr-2">
          <Webhook className="h-4 w-4 text-brand shrink-0" />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 font-mono text-xs">
              <span className="font-semibold text-fg truncate max-w-[200px]" title={endpoint.url}>
                {endpoint.url}
              </span>
              <button
                type="button"
                onClick={() => handleCopy(endpoint.url)}
                className="text-fg-muted hover:text-fg shrink-0 cursor-pointer"
                title="Copy URL"
              >
                {copied ? <Check className="h-3 w-3 text-success" /> : <Copy className="h-3 w-3" />}
              </button>
            </div>
            <span className="text-[11px] text-fg-muted truncate block" title={endpoint.description || 'Configured webhook destination'}>
              {endpoint.description || 'Configured webhook destination'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onEdit(endpoint)}
            className="h-7 gap-1 px-2 text-xs font-mono"
            title="Edit endpoint"
          >
            <Pencil className="h-3 w-3" />
            <span>Edit</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => onToggleStatus(endpoint)}
            className="h-7 gap-1 px-2 text-xs font-mono"
            title={isEnabled ? 'Disable endpoint' : 'Enable endpoint'}
          >
            <Power className="h-3 w-3" />
            <span>{isEnabled ? 'Disable' : 'Enable'}</span>
          </Button>

          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-fg-muted hover:bg-surface-elevated hover:text-fg transition-colors cursor-pointer ml-1"
            aria-label="Close detail panel"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Meta Specs Grid (2x2 clean layout for side drawer) */}
      <div className="shrink-0 grid grid-cols-2 divide-x divide-y divide-border border-b border-border/60 bg-surface-elevated/20">
        <div className="p-3 min-w-0">
          <span className="text-[10px] font-mono uppercase tracking-wider text-fg-muted">Status</span>
          <div className="mt-1">
            <StatusBadge status={isEnabled ? 'active' : 'inactive'} />
          </div>
        </div>

        <div className="p-3 min-w-0 border-t-0">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono uppercase tracking-wider text-fg-muted">Secret</span>
            <button
              type="button"
              onClick={() => onRotateSecret(endpoint)}
              className="text-[10px] font-mono text-warning hover:underline cursor-pointer inline-flex items-center gap-0.5"
              title="Rotate secret"
            >
              <RotateCw className="h-2.5 w-2.5" />
              <span>Rotate</span>
            </button>
          </div>
          <div className="mt-1 font-mono text-xs text-fg-secondary truncate">
            whsec_••••{endpoint.secretLast4 || '????'}
          </div>
        </div>

        <div className="p-3 min-w-0">
          <span className="text-[10px] font-mono uppercase tracking-wider text-fg-muted">Topics</span>
          <div className="mt-1 truncate font-mono text-xs text-fg">
            {isAllEvents ? 'All (*)' : `${filters.length} events`}
          </div>
        </div>

        <div className="p-3 min-w-0">
          <span className="text-[10px] font-mono uppercase tracking-wider text-fg-muted">Created</span>
          <div className="mt-1 font-mono text-xs text-fg-secondary truncate">
            {endpoint.createdAt ? formatRelativeTime(endpoint.createdAt) : '—'}
          </div>
        </div>
      </div>

      {/* Scrollable Body Content */}
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
        {/* Subscribed Events Tag Section */}
        <div className="p-3.5 border-b border-border/60 bg-surface-elevated/10 shrink-0 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-fg text-xs">Event Filters</span>
            {isRotating && (
              <span className="inline-flex items-center gap-1 text-warning text-[10px] font-mono">
                <ShieldAlert className="h-3 w-3" />
                Dual secret active
              </span>
            )}
          </div>

          <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto">
            {isAllEvents ? (
              <span className="inline-flex items-center gap-1 rounded bg-brand/10 border border-brand/30 px-2 py-0.5 font-mono text-[10px] text-brand">
                <Sparkles className="h-2.5 w-2.5" />
                All integration events (*)
              </span>
            ) : (
              filters.map((filterId) => (
                <span
                  key={filterId}
                  className="rounded border border-border bg-surface-elevated px-2 py-0.5 font-mono text-[10px] text-fg truncate max-w-[160px]"
                  title={filterId}
                >
                  {formatWebhookEventShort(filterId)}
                </span>
              ))
            )}
          </div>
        </div>

        {/* Deliveries Header & Search */}
        <div className="shrink-0 flex items-center justify-between border-b border-border/60 bg-surface-elevated/40 px-3.5 py-2">
          <span className="text-[11px] font-mono uppercase tracking-wider text-fg-muted">
            Deliveries ({deliveries.length})
          </span>
          <div className="flex items-center gap-1.5">
            <div className="relative w-32">
              <Search className="absolute left-1.5 top-1/2 -translate-y-1/2 h-3 w-3 text-fg-muted" />
              <input
                type="text"
                value={deliverySearch}
                onChange={(e) => setDeliverySearch(e.target.value)}
                placeholder="Filter…"
                className="w-full pl-5 pr-1.5 py-0.5 text-[10px] rounded border border-border bg-surface font-mono text-fg placeholder:text-fg-muted"
              />
            </div>
          </div>
        </div>

        {/* Deliveries Table Container */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
          {isLoadingDeliveries ? (
            <div className="flex h-24 items-center justify-center">
              <Loader2 className="h-4 w-4 animate-spin text-fg-muted" />
            </div>
          ) : filteredDeliveries.length === 0 ? (
            <div className="p-6 text-center text-xs font-mono text-fg-muted">
              No deliveries logged for this endpoint yet.
            </div>
          ) : (
            <Table containerClassName="overflow-visible">
              <TableHeader className="bg-surface border-b border-border/80 sticky top-0 z-10">
                <TableRow className="border-b border-border">
                  <TableHead className="h-7 px-2.5 text-[10px] font-medium text-fg-muted">
                    Event
                  </TableHead>
                  <TableHead className="h-7 px-2.5 text-[10px] font-medium text-fg-muted">
                    Status
                  </TableHead>
                  <TableHead className="h-7 px-2.5 text-[10px] font-medium text-fg-muted">
                    When
                  </TableHead>
                  <TableHead className="h-7 px-2.5 text-right text-[10px] font-medium text-fg-muted">
                    Action
                  </TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {filteredDeliveries.map((d) => {
                  const isSuccess =
                    d.status === 'delivered' ||
                    (d.httpStatus && d.httpStatus >= 200 && d.httpStatus < 300);

                  return (
                    <TableRow
                      key={d.id}
                      onClick={() => onInspectDelivery(d)}
                      className="h-8 cursor-pointer hover:bg-surface-elevated/60"
                    >
                      <TableCell className="px-2.5 py-1 font-mono text-[11px]">
                        <span className="text-fg truncate max-w-[100px] block" title={d.eventType}>
                          {formatWebhookEventShort(d.eventType)}
                        </span>
                      </TableCell>

                      <TableCell className="px-2.5 py-1">
                        <span
                          className={cn(
                            'text-[10px] font-medium font-mono',
                            isSuccess ? 'text-success' : 'text-danger'
                          )}
                        >
                          {d.httpStatus ? `HTTP ${d.httpStatus}` : d.status}
                        </span>
                      </TableCell>

                      <TableCell className="px-2.5 py-1 font-mono text-[10px] text-fg-muted">
                        {d.createdAt ? formatRelativeTime(d.createdAt) : '—'}
                      </TableCell>

                      <TableCell className="px-2.5 py-1 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            onReplayDelivery(d.id);
                          }}
                          disabled={isReplaying}
                          className="h-5 px-1.5 text-[10px] text-brand hover:text-brand"
                          title="Replay delivery"
                        >
                          <RotateCcw className="h-2.5 w-2.5 mr-0.5" />
                          Replay
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </div>
      </div>
    </div>
  );
}
