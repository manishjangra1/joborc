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
import { formatWebhookEventShort, getWebhookEventById } from '@jobinn/contracts-notifications';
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
    <div className="flex flex-col rounded-lg border border-border bg-surface text-fg shadow-sm">
      {/* Panel Header */}
      <div className="flex items-center justify-between border-b border-border/80 p-3.5 bg-surface-elevated/20">
        <div className="flex items-center gap-2 min-w-0 pr-2">
          <Webhook className="h-4 w-4 text-brand shrink-0" />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 font-mono text-xs">
              <span className="font-semibold text-fg truncate max-w-[240px]" title={endpoint.url}>
                {endpoint.url}
              </span>
              <button
                type="button"
                onClick={() => handleCopy(endpoint.url)}
                className="text-fg-muted hover:text-fg"
                title="Copy URL"
              >
                {copied ? <Check className="h-3 w-3 text-success" /> : <Copy className="h-3 w-3" />}
              </button>
            </div>
            <span className="text-[11px] text-fg-muted truncate block">
              {endpoint.description || 'Configured webhook destination'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onEdit(endpoint)}
            className="h-7 gap-1 px-2 text-xs font-mono"
            title="Edit endpoint"
          >
            <Pencil className="h-3 w-3" />
            <span className="hidden sm:inline">Edit</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => onToggleStatus(endpoint)}
            className="h-7 gap-1 px-2 text-xs font-mono"
            title={isEnabled ? 'Disable endpoint' : 'Enable endpoint'}
          >
            <Power className="h-3 w-3" />
            <span className="hidden sm:inline">{isEnabled ? 'Disable' : 'Enable'}</span>
          </Button>

          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-fg-muted hover:bg-surface-elevated hover:text-fg transition-colors ml-1"
            aria-label="Close detail panel"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Panel Body */}
      <div className="p-4 space-y-4">
        {/* Meta Grid */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="rounded border border-border/70 bg-surface-elevated/40 p-2.5">
            <span className="text-[11px] text-fg-muted block">Status</span>
            <div className="mt-1">
              <StatusBadge status={isEnabled ? 'active' : 'inactive'} />
            </div>
          </div>

          <div className="rounded border border-border/70 bg-surface-elevated/40 p-2.5">
            <span className="text-[11px] text-fg-muted block">Created</span>
            <span className="mt-1 block font-mono text-fg-secondary">
              {endpoint.createdAt ? formatRelativeTime(endpoint.createdAt) : '—'}
            </span>
          </div>
        </div>

        {/* Signing Secret Status */}
        <div className="rounded-lg border border-border bg-surface-elevated/40 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-fg">
              <KeyRound className="h-3.5 w-3.5 text-fg-secondary" />
              <span>Signing Secret</span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onRotateSecret(endpoint)}
              className="h-6 px-1.5 text-[11px] text-warning hover:text-warning"
            >
              <RotateCw className="h-2.5 w-2.5 mr-1" />
              Rotate
            </Button>
          </div>

          <div className="flex items-center justify-between gap-2 rounded border border-border bg-surface px-2.5 py-1.5 font-mono text-xs text-fg">
            <span className="text-fg-secondary text-[11px]">
              whsec_••••••••••••••••••••••••{endpoint.secretLast4 || '????'}
            </span>
            <ShieldCheck className="h-3.5 w-3.5 text-success shrink-0" />
          </div>

          {isRotating && (
            <div className="flex items-start gap-1.5 rounded border border-warning/40 bg-warning/10 p-2 text-[11px] text-warning">
              <ShieldAlert className="h-3.5 w-3.5 shrink-0 mt-0.5" />
              <span>
                Dual-signing active until {new Date(endpoint.graceExpiresAt!).toLocaleTimeString()}.
              </span>
            </div>
          )}
        </div>

        {/* Subscribed Events */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-fg">Subscribed Event Topics</span>
            <span className="font-mono text-[10px] text-fg-muted">
              {isAllEvents ? 'All (*)' : `${filters.length} topics`}
            </span>
          </div>

          <div className="flex flex-wrap gap-1">
            {isAllEvents ? (
              <span className="inline-flex items-center gap-1 rounded bg-brand/10 border border-brand/30 px-2 py-0.5 font-mono text-[10px] text-brand">
                <Sparkles className="h-2.5 w-2.5" />
                All integration events (*)
              </span>
            ) : (
              filters.map((filterId) => (
                <span
                  key={filterId}
                  className="rounded border border-border bg-surface-elevated px-2 py-0.5 font-mono text-[10px] text-fg"
                  title={filterId}
                >
                  {formatWebhookEventShort(filterId)}
                </span>
              ))
            )}
          </div>
        </div>

        {/* Deliveries Table */}
        <div className="space-y-2 border-t border-border/80 pt-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-semibold text-fg">Recent Deliveries</h4>
            <span className="text-[11px] text-fg-muted font-mono">
              {deliveries.length} attempts
            </span>
          </div>

          {isLoadingDeliveries ? (
            <div className="flex h-24 items-center justify-center rounded border border-border bg-surface">
              <Loader2 className="h-4 w-4 animate-spin text-fg-muted" />
            </div>
          ) : filteredDeliveries.length === 0 ? (
            <div className="rounded border border-border bg-surface p-4 text-center text-[11px] text-fg-muted">
              No deliveries logged yet for this endpoint.
            </div>
          ) : (
            <div className="max-h-60 overflow-y-auto rounded border border-border bg-surface">
              <Table>
                <TableHeader className="bg-surface-elevated/40 sticky top-0">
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
                          <span className="text-fg">{formatWebhookEventShort(d.eventType)}</span>
                        </TableCell>

                        <TableCell className="px-2.5 py-1">
                          <span
                            className={cn(
                              'text-[10px] font-medium',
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
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
