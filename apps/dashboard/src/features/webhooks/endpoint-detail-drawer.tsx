'use client';

import * as React from 'react';
import { useState } from 'react';
import { Drawer } from '@/components/ui/drawer';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/status-badge';
import { formatRelativeTime } from '@/lib/format';
import { formatWebhookEventShort, getWebhookEventById } from '@jobinn/contracts-notifications';
import type { WebhookEndpoint, WebhookDelivery } from './types';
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
  Layers,
  Sparkles,
  ExternalLink,
  ShieldCheck,
  ShieldAlert,
  Search,
  Eye,
  Loader2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface EndpointDetailDrawerProps {
  endpoint: WebhookEndpoint | null;
  deliveries: WebhookDelivery[];
  isLoadingDeliveries: boolean;
  onClose: () => void;
  onEditEndpoint: (endpoint: WebhookEndpoint) => void;
  onRotateSecret: (endpoint: WebhookEndpoint) => void;
  onToggleStatus: (endpoint: WebhookEndpoint) => void;
  onDeleteEndpoint: (endpoint: WebhookEndpoint) => void;
  onInspectDelivery: (delivery: WebhookDelivery) => void;
  onReplayDelivery: (deliveryId: string) => void;
  isReplaying?: boolean;
}

export function EndpointDetailDrawer({
  endpoint,
  deliveries,
  isLoadingDeliveries,
  onClose,
  onEditEndpoint,
  onRotateSecret,
  onToggleStatus,
  onDeleteEndpoint,
  onInspectDelivery,
  onReplayDelivery,
  isReplaying = false,
}: EndpointDetailDrawerProps) {
  const [copied, setCopied] = useState(false);
  const [deliverySearch, setDeliverySearch] = useState('');

  if (!endpoint) return null;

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
    <Drawer
      open={Boolean(endpoint)}
      onClose={onClose}
      size="xl"
      title={
        <div className="flex items-center gap-2 font-mono text-xs">
          <Webhook className="h-4 w-4 text-brand shrink-0" />
          <span className="font-semibold text-fg truncate max-w-md">{endpoint.url}</span>
          <button
            type="button"
            onClick={() => handleCopy(endpoint.url)}
            className="text-fg-muted hover:text-fg"
            title="Copy URL"
          >
            {copied ? <Check className="h-3 w-3 text-success" /> : <Copy className="h-3 w-3" />}
          </button>
        </div>
      }
      description={endpoint.description || 'Configured webhook destination'}
    >
      <div className="space-y-6">
        {/* Actions Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-3">
          <div className="flex items-center gap-2">
            <StatusBadge status={isEnabled ? 'active' : 'inactive'} />
            <span className="text-xs text-fg-muted font-mono">
              ID: {endpoint.id.slice(0, 16)}…
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onEditEndpoint(endpoint)}
              className="h-7 gap-1 px-2.5 text-xs"
            >
              <Pencil className="h-3 w-3" />
              Edit
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => onRotateSecret(endpoint)}
              className="h-7 gap-1 px-2.5 text-xs text-warning hover:text-warning"
            >
              <RotateCw className="h-3 w-3" />
              Rotate secret
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => onToggleStatus(endpoint)}
              className="h-7 gap-1 px-2.5 text-xs"
            >
              <Power className="h-3 w-3" />
              {isEnabled ? 'Disable' : 'Enable'}
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => onDeleteEndpoint(endpoint)}
              className="h-7 px-2 text-xs text-danger hover:bg-danger/10 hover:text-danger"
            >
              <Trash2 className="h-3 w-3" />
            </Button>
          </div>
        </div>

        {/* Security & Signing Secret Card */}
        <div className="rounded-lg border border-border bg-surface-elevated/40 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-fg-secondary" />
              <span className="text-xs font-semibold text-fg">Signing Secret</span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onRotateSecret(endpoint)}
              className="h-6 px-2 text-[11px] text-fg-muted hover:text-fg"
            >
              Rotate
            </Button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-surface p-2.5 font-mono text-xs text-fg">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-3.5 w-3.5 text-success" />
              <span>whsec_••••••••••••••••••••••••{endpoint.secretLast4 || '????'}</span>
            </div>
            <span className="text-[11px] text-fg-muted">Active signature secret</span>
          </div>

          {isRotating && (
            <div className="flex items-start gap-2 rounded-md border border-warning/40 bg-warning/10 p-2.5 text-xs text-warning">
              <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold">Dual-signing grace period active.</span>
                <p className="text-[11px] opacity-90 mt-0.5">
                  Both current and previous secret (ending in …{endpoint.graceSecretLast4}) are
                  signed until {new Date(endpoint.graceExpiresAt!).toLocaleString()}.
                </p>
              </div>
            </div>
          )}

          <p className="text-[11px] text-fg-muted leading-relaxed">
            Requests sent to this URL include a <code className="font-mono text-fg">Jobinn-Signature</code> header generated via HMAC-SHA256 to verify origin authenticity.
          </p>
        </div>

        {/* Subscribed Events Section */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-fg">Subscribed Event Topics</span>
            <span className="text-[11px] text-fg-muted font-mono">
              {isAllEvents ? 'All (*)' : `${filters.length} topics`}
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {isAllEvents ? (
              <div className="flex items-center gap-1.5 rounded-md border border-brand/30 bg-brand/10 px-2.5 py-1 text-xs text-brand font-mono">
                <Sparkles className="h-3 w-3" />
                <span>Wildcard Subscription (*) — Receives all organization events</span>
              </div>
            ) : (
              filters.map((filterId) => {
                const def = getWebhookEventById(filterId);
                return (
                  <div
                    key={filterId}
                    className="flex flex-col gap-0.5 rounded-md border border-border bg-surface-elevated px-2.5 py-1.5 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-fg">{def?.name || filterId}</span>
                      <span className="font-mono text-[10px] text-fg-muted">{filterId}</span>
                    </div>
                    {def?.description && (
                      <span className="text-[11px] text-fg-muted leading-tight">
                        {def.description}
                      </span>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Recent Deliveries Stream */}
        <div className="space-y-3 border-t border-border/80 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-semibold text-fg">Recent Deliveries</h3>
              <p className="text-[11px] text-fg-muted">
                Delivery attempts and inspection logs for this endpoint.
              </p>
            </div>

            <div className="relative w-48">
              <Search className="absolute left-2.5 top-2 h-3 w-3 text-fg-muted" />
              <input
                type="text"
                value={deliverySearch}
                onChange={(e) => setDeliverySearch(e.target.value)}
                placeholder="Filter deliveries..."
                className="h-7 w-full rounded border border-border bg-surface pl-7 pr-2 text-xs text-fg placeholder:text-fg-muted focus:border-brand focus:outline-none"
              />
            </div>
          </div>

          {isLoadingDeliveries ? (
            <div className="flex h-28 items-center justify-center rounded-lg border border-border bg-surface">
              <Loader2 className="h-5 w-5 animate-spin text-fg-muted" />
            </div>
          ) : filteredDeliveries.length === 0 ? (
            <div className="rounded-lg border border-border bg-surface p-6 text-center text-xs text-fg-muted">
              {deliverySearch
                ? 'No deliveries matching your search.'
                : 'No deliveries recorded yet for this endpoint. Events matching your filter will be logged here.'}
            </div>
          ) : (
            <div className="overflow-hidden rounded-lg border border-border bg-surface">
              <Table>
                <TableHeader className="bg-surface-elevated/40">
                  <TableRow className="border-b border-border">
                    <TableHead className="h-8 px-3 text-[11px] font-medium text-fg-muted">
                      Event
                    </TableHead>
                    <TableHead className="h-8 px-3 text-[11px] font-medium text-fg-muted">
                      Status
                    </TableHead>
                    <TableHead className="h-8 px-3 text-[11px] font-medium text-fg-muted">
                      HTTP / Attempt
                    </TableHead>
                    <TableHead className="h-8 px-3 text-[11px] font-medium text-fg-muted">
                      When
                    </TableHead>
                    <TableHead className="h-8 px-3 text-right text-[11px] font-medium text-fg-muted">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {filteredDeliveries.map((d) => {
                    const isSuccess = d.status === 'delivered' || (d.httpStatus && d.httpStatus >= 200 && d.httpStatus < 300);
                    const isFailed = d.status === 'failed_permanently';

                    return (
                      <TableRow
                        key={d.id}
                        onClick={() => onInspectDelivery(d)}
                        className="h-10 cursor-pointer hover:bg-surface-elevated/60"
                      >
                        <TableCell className="px-3 py-2">
                          <span className="font-mono text-xs font-medium text-fg">
                            {formatWebhookEventShort(d.eventType)}
                          </span>
                        </TableCell>

                        <TableCell className="px-3 py-2">
                          <span
                            className={cn(
                              'inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-medium',
                              isSuccess
                                ? 'bg-success/10 text-success'
                                : isFailed
                                  ? 'bg-danger/10 text-danger'
                                  : 'bg-surface-elevated text-fg-muted'
                            )}
                          >
                            {d.status}
                          </span>
                        </TableCell>

                        <TableCell className="px-3 py-2 font-mono text-xs">
                          {d.httpStatus ? (
                            <span
                              className={cn(
                                isSuccess
                                  ? 'text-success'
                                  : d.httpStatus >= 500
                                    ? 'text-danger'
                                    : 'text-warning'
                              )}
                            >
                              HTTP {d.httpStatus}
                            </span>
                          ) : (
                            <span className="text-fg-muted">—</span>
                          )}
                          <span className="text-fg-muted text-[11px] ml-1.5">
                            (att {d.attempt}/{d.maxAttempts})
                          </span>
                        </TableCell>

                        <TableCell className="px-3 py-2 font-mono text-xs text-fg-muted">
                          {d.createdAt ? formatRelativeTime(d.createdAt) : '—'}
                        </TableCell>

                        <TableCell className="px-3 py-2 text-right">
                          <div
                            className="inline-flex items-center gap-1"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => onInspectDelivery(d)}
                              className="h-6 px-1.5 text-[11px] text-fg-muted hover:text-fg"
                              title="Inspect payload & headers"
                            >
                              <Eye className="h-3 w-3 mr-1" />
                              Inspect
                            </Button>

                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => onReplayDelivery(d.id)}
                              disabled={isReplaying}
                              className="h-6 px-1.5 text-[11px] text-brand hover:text-brand"
                              title="Replay this delivery attempt"
                            >
                              <RotateCcw className="h-3 w-3 mr-1" />
                              Replay
                            </Button>
                          </div>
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
    </Drawer>
  );
}
