'use client';

import * as React from 'react';
import { useState } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/status-badge';
import { EmptyState } from '@/components/ui/empty-state';
import { formatRelativeTime } from '@/lib/format';
import { formatWebhookEventShort } from '@jobinn/contracts-notifications';
import type { WebhookEndpoint } from './types';
import {
  Webhook,
  Plus,
  Pencil,
  RotateCw,
  Trash2,
  Copy,
  Check,
  Power,
  ExternalLink,
  ChevronRight,
  ShieldAlert,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface EndpointsTableProps {
  endpoints: WebhookEndpoint[];
  selectedEndpointId?: string | null;
  onSelectEndpoint: (endpoint: WebhookEndpoint) => void;
  onAddEndpoint: () => void;
  onEditEndpoint: (endpoint: WebhookEndpoint) => void;
  onRotateSecret: (endpoint: WebhookEndpoint) => void;
  onToggleStatus: (endpoint: WebhookEndpoint) => void;
  onDeleteEndpoint: (endpoint: WebhookEndpoint) => void;
}

export function EndpointsTable({
  endpoints,
  selectedEndpointId,
  onSelectEndpoint,
  onAddEndpoint,
  onEditEndpoint,
  onRotateSecret,
  onToggleStatus,
  onDeleteEndpoint,
}: EndpointsTableProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = (e: React.MouseEvent, text: string, id: string) => {
    e.stopPropagation();
    void navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="w-full">
      <Table className="min-w-[700px]">
        <TableHeader className="bg-surface-elevated/40">
            <TableRow className="border-b border-border">
              <TableHead className="h-9 px-4 text-xs font-medium text-fg-muted">
                Endpoint URL
              </TableHead>
              <TableHead className="h-9 px-4 text-xs font-medium text-fg-muted">
                Subscribed Events
              </TableHead>
              <TableHead className="h-9 px-4 text-xs font-medium text-fg-muted">
                Status
              </TableHead>
              <TableHead className="h-9 px-4 text-xs font-medium text-fg-muted">
                Created
              </TableHead>
              <TableHead className="h-9 px-4 text-right text-xs font-medium text-fg-muted">
                Actions
              </TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {endpoints.map((ep) => {
              const isSelected = ep.id === selectedEndpointId;
              const isEnabled = ep.status === 'enabled';
              const filters = ep.eventFilters || [];
              const isAllEvents = filters.length === 0 || filters.includes('*');

              return (
                <TableRow
                  key={ep.id}
                  onClick={() => onSelectEndpoint(ep)}
                  className={cn(
                    'group h-12 cursor-pointer transition-colors hover:bg-surface-elevated/60',
                    isSelected && 'bg-surface-elevated/80 font-medium'
                  )}
                >
                  {/* Endpoint URL & Secret */}
                  <TableCell className="px-4 py-2.5">
                    <div className="flex flex-col gap-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-fg truncate max-w-[280px] sm:max-w-md">
                          {ep.url}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => handleCopy(e, ep.url, `url-${ep.id}`)}
                          className="opacity-0 group-hover:opacity-100 text-fg-muted hover:text-fg transition-opacity p-0.5"
                          title="Copy URL"
                        >
                          {copiedId === `url-${ep.id}` ? (
                            <Check className="h-3 w-3 text-success" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                        </button>
                      </div>

                      <div className="flex items-center gap-2 text-[11px] text-fg-muted">
                        <span className="font-mono text-[10px] text-fg-secondary">
                          whsec_••••{ep.secretLast4 || '????'}
                        </span>
                        {ep.description && (
                          <>
                            <span>·</span>
                            <span className="truncate max-w-[200px] text-fg-muted">
                              {ep.description}
                            </span>
                          </>
                        )}
                        {ep.graceExpiresAt && new Date(ep.graceExpiresAt) > new Date() && (
                          <>
                            <span>·</span>
                            <span className="inline-flex items-center gap-1 text-warning text-[10px]">
                              <ShieldAlert className="h-2.5 w-2.5" />
                              Rotating (dual secret active)
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </TableCell>

                  {/* Subscribed Events */}
                  <TableCell className="px-4 py-2.5">
                    <div className="flex flex-wrap items-center gap-1">
                      {isAllEvents ? (
                        <span className="rounded border border-brand/30 bg-brand/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-brand">
                          All events (*)
                        </span>
                      ) : (
                        <>
                          {filters.slice(0, 2).map((ev) => (
                            <span
                              key={ev}
                              className="rounded border border-border bg-surface-elevated px-1.5 py-0.5 font-mono text-[10px] text-fg-secondary"
                            >
                              {formatWebhookEventShort(ev)}
                            </span>
                          ))}
                          {filters.length > 2 && (
                            <span className="rounded border border-border/80 bg-surface-elevated/80 px-1.5 py-0.5 text-[10px] font-medium text-fg-muted">
                              +{filters.length - 2} more
                            </span>
                          )}
                        </>
                      )}
                    </div>
                  </TableCell>

                  {/* Status */}
                  <TableCell className="px-4 py-2.5">
                    <StatusBadge status={isEnabled ? 'active' : 'inactive'} />
                  </TableCell>

                  {/* Created */}
                  <TableCell className="px-4 py-2.5 font-mono text-xs text-fg-muted">
                    {ep.createdAt ? formatRelativeTime(ep.createdAt) : '—'}
                  </TableCell>

                  {/* Actions */}
                  <TableCell className="px-4 py-2.5 text-right">
                    <div
                      className="inline-flex items-center justify-end gap-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onSelectEndpoint(ep)}
                        className="h-7 px-2 text-xs text-fg-muted hover:text-fg"
                        title="View details & deliveries"
                      >
                        Inspect
                        <ChevronRight className="ml-1 h-3 w-3" />
                      </Button>

                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onEditEndpoint(ep)}
                        className="h-7 w-7 p-0 text-fg-muted hover:text-fg"
                        title="Edit endpoint"
                      >
                        <Pencil className="h-3 w-3" />
                      </Button>

                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onRotateSecret(ep)}
                        className="h-7 w-7 p-0 text-fg-muted hover:text-warning"
                        title="Rotate signing secret"
                      >
                        <RotateCw className="h-3 w-3" />
                      </Button>

                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onToggleStatus(ep)}
                        className={cn(
                          'h-7 w-7 p-0',
                          isEnabled
                            ? 'text-fg-muted hover:text-warning'
                            : 'text-fg-muted hover:text-success'
                        )}
                        title={isEnabled ? 'Disable endpoint' : 'Enable endpoint'}
                      >
                        <Power className="h-3 w-3" />
                      </Button>

                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onDeleteEndpoint(ep)}
                        className="h-7 w-7 p-0 text-fg-muted hover:text-danger"
                        title="Delete endpoint"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    );
  }
