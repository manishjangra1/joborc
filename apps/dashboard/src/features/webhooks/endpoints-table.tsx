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
import { formatRelativeTime } from '@/lib/format';
import { webhooksCopy } from '@/config/observe-manage';
import { formatWebhookEventShort } from '@joborc/contracts-notifications';
import type { WebhookEndpoint } from './types';
import {
  Pencil,
  RotateCw,
  Trash2,
  Copy,
  Check,
  Power,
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
    <div className="h-full flex flex-col min-h-0">
      <div className="flex-1 min-h-0 overflow-auto overscroll-contain">
        <Table containerClassName="overflow-visible">
          <TableHeader className="sticky top-0 z-10 bg-surface border-b border-border/80 shadow-xs">
            <TableRow className="border-b border-border">
              <TableHead className="h-9 px-4 text-xs font-medium text-fg-muted">
                {webhooksCopy.columns.url}
              </TableHead>
              <TableHead className="h-9 px-4 text-xs font-medium text-fg-muted">
                {webhooksCopy.columns.events}
              </TableHead>
              <TableHead className="h-9 px-4 text-xs font-medium text-fg-muted">
                {webhooksCopy.columns.status}
              </TableHead>
              <TableHead className="h-9 px-4 text-xs font-medium text-fg-muted">
                {webhooksCopy.columns.created}
              </TableHead>
              <TableHead className="h-9 px-4 text-right text-xs font-medium text-fg-muted">
                {webhooksCopy.columns.actions}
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
                    isSelected && 'bg-brand/5 border-l-2 border-l-brand hover:bg-brand/10'
                  )}
                >
                  {/* Endpoint URL & Secret */}
                  <TableCell className="px-4 py-2.5">
                    <div className="flex flex-col gap-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-fg truncate max-w-[240px] sm:max-w-md">
                          {ep.url}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => handleCopy(e, ep.url, `url-${ep.id}`)}
                          className="opacity-0 group-hover:opacity-100 text-fg-muted hover:text-fg transition-opacity p-0.5 cursor-pointer"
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
                            <span className="truncate max-w-[180px] text-fg-muted">
                              {ep.description}
                            </span>
                          </>
                        )}
                        {ep.graceExpiresAt && new Date(ep.graceExpiresAt) > new Date() && (
                          <>
                            <span>·</span>
                            <span className="inline-flex items-center gap-1 text-warning text-[10px]">
                              <ShieldAlert className="h-2.5 w-2.5" />
                              Rotating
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
                        className={cn(
                          'h-7 px-2 text-xs font-mono transition-colors',
                          isSelected ? 'text-brand font-semibold' : 'text-fg-muted hover:text-fg'
                        )}
                        title={webhooksCopy.actions.inspect}
                      >
                        <span>{isSelected ? 'Viewing' : webhooksCopy.actions.inspect}</span>
                        <ChevronRight className="ml-0.5 h-3 w-3" />
                      </Button>

                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onEditEndpoint(ep)}
                        className="h-7 w-7 p-0 text-fg-muted hover:text-fg"
                        title={webhooksCopy.actions.edit}
                      >
                        <Pencil className="h-3 w-3" />
                      </Button>

                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onRotateSecret(ep)}
                        className="h-7 w-7 p-0 text-fg-muted hover:text-warning"
                        title={webhooksCopy.actions.rotate}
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
    </div>
  );
}
