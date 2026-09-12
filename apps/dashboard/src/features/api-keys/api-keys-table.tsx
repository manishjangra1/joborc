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
import { formatRelativeTime } from '@/lib/format';
import { ApiKeyRow } from './types';
import { RotateCw, Trash2, Copy, Check, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ApiKeysTableProps {
  keys: ApiKeyRow[];
  selectedKeyId?: string | null;
  onSelectKey: (key: ApiKeyRow) => void;
  onRotateKey: (key: ApiKeyRow) => void;
  onRevokeKey: (key: ApiKeyRow) => void;
  isRotatePending?: boolean;
  isRevokePending?: boolean;
}

export function ApiKeysTable({
  keys,
  selectedKeyId,
  onSelectKey,
  onRotateKey,
  onRevokeKey,
  isRotatePending = false,
  isRevokePending = false,
}: ApiKeysTableProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = (e: React.MouseEvent, text: string, id: string) => {
    e.stopPropagation();
    void navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="w-full">
      {/* Desktop & Tablet Table */}
      <div className="hidden sm:block">
        <Table className="min-w-[680px]">
          <TableHeader className="bg-surface-elevated/40">
            <TableRow className="border-b border-border">
              <TableHead className="h-9 px-4 text-xs font-medium text-fg-muted">Name</TableHead>
              <TableHead className="h-9 px-4 text-xs font-medium text-fg-muted">Key Prefix</TableHead>
              <TableHead className="h-9 px-4 text-xs font-medium text-fg-muted">Scopes</TableHead>
              <TableHead className="h-9 px-4 text-xs font-medium text-fg-muted">Created</TableHead>
              <TableHead className="h-9 px-4 text-xs font-medium text-fg-muted">Last Used</TableHead>
              <TableHead className="h-9 px-4 text-xs font-medium text-fg-muted">Status</TableHead>
              <TableHead className="h-9 px-4 text-right text-xs font-medium text-fg-muted">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {keys.map((k) => {
              const isRevoked = Boolean(k.revokedAt);
              const isSelected = k.id === selectedKeyId;
              const prefix = k.keyPrefix || k.prefix || 'jk_...';
              const isTest = prefix.startsWith('jk_test_');
              const scopes = Array.isArray(k.scopes) ? k.scopes : [];
              const visibleScopes = scopes.slice(0, 2);
              const remainingCount = scopes.length - visibleScopes.length;

              return (
                <TableRow
                  key={k.id}
                  onClick={() => onSelectKey(k)}
                  className={cn(
                    'group h-12 cursor-pointer transition-colors hover:bg-surface-elevated/60',
                    isSelected && 'bg-surface-elevated/80 font-medium',
                    isRevoked && 'opacity-60'
                  )}
                >
                  {/* Name + Environment Tag */}
                  <TableCell className="px-4 py-2.5">
                    <div className="flex items-center gap-2 whitespace-nowrap">
                      <span className="font-medium text-fg text-xs group-hover:text-brand transition-colors">
                        {k.name}
                      </span>
                      <span
                        className={cn(
                          'px-1.5 py-0.5 rounded text-[10px] font-mono font-medium',
                          isTest
                            ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                            : 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                        )}
                      >
                        {isTest ? 'test' : 'live'}
                      </span>
                    </div>
                  </TableCell>

                  {/* Key Prefix (Monospace with copy) */}
                  <TableCell className="px-4 py-2.5">
                    <div className="flex items-center gap-1.5 font-mono text-[11px] text-fg-secondary whitespace-nowrap">
                      <span className="text-fg font-medium">{prefix}</span>
                      <span className="text-fg-muted">••••••••</span>
                      <button
                        type="button"
                        onClick={(e) => handleCopy(e, prefix, k.id)}
                        className="opacity-0 group-hover:opacity-100 p-1 hover:bg-surface-elevated rounded text-fg-muted hover:text-fg transition-all"
                        title="Copy key prefix"
                      >
                        {copiedId === k.id ? (
                          <Check className="h-3 w-3 text-emerald-500" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                      </button>
                    </div>
                  </TableCell>

                  {/* Scopes */}
                  <TableCell className="px-4 py-2.5">
                    <div className="flex items-center gap-1 whitespace-nowrap">
                      {visibleScopes.map((scope) => (
                        <span
                          key={scope}
                          className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-surface-elevated border border-border text-fg-secondary shrink-0"
                        >
                          {scope}
                        </span>
                      ))}
                      {remainingCount > 0 && (
                        <span className="text-[10px] font-mono text-fg-muted px-1 py-0.5 rounded bg-surface-elevated/40 border border-border/50 shrink-0">
                          +{remainingCount} more
                        </span>
                      )}
                      {scopes.length === 0 && (
                        <span className="text-[11px] text-fg-muted">—</span>
                      )}
                    </div>
                  </TableCell>

                  {/* Created */}
                  <TableCell className="px-4 py-2.5 text-xs text-fg-muted whitespace-nowrap">
                    {k.createdAt ? formatRelativeTime(k.createdAt) : '—'}
                  </TableCell>

                  {/* Last Used */}
                  <TableCell className="px-4 py-2.5 text-xs whitespace-nowrap">
                    {k.lastUsedAt ? (
                      <span className="text-fg-secondary font-mono text-[11px]">
                        {formatRelativeTime(k.lastUsedAt)}
                      </span>
                    ) : (
                      <span className="text-fg-muted text-[11px]">Never</span>
                    )}
                  </TableCell>

                  {/* Status */}
                  <TableCell className="px-4 py-2.5 whitespace-nowrap">
                    <StatusBadge status={isRevoked ? 'revoked' : 'active'} />
                  </TableCell>

                  {/* Actions */}
                  <TableCell className="px-4 py-2.5 text-right whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1">
                      {!isRevoked ? (
                        <>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={isRotatePending}
                            onClick={(e) => {
                              e.stopPropagation();
                              onRotateKey(k);
                            }}
                            className="h-7 px-2 text-xs text-fg-muted hover:text-warning"
                            title="Rotate key"
                          >
                            <RotateCw className="h-3.5 w-3.5 mr-1" />
                            Rotate
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={isRevokePending}
                            onClick={(e) => {
                              e.stopPropagation();
                              onRevokeKey(k);
                            }}
                            className="h-7 px-2 text-xs text-danger/80 hover:text-danger hover:bg-danger/10"
                            title="Revoke key"
                          >
                            <Trash2 className="h-3.5 w-3.5 mr-1" />
                            Revoke
                          </Button>
                        </>
                      ) : (
                        <span className="text-[11px] text-fg-muted px-2 py-1">Revoked</span>
                      )}
                      <ChevronRight className="h-4 w-4 text-fg-muted group-hover:text-fg transition-colors shrink-0" />
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {/* Mobile Card List (<640px) */}
      <div className="sm:hidden space-y-2 p-2">
        {keys.map((k) => {
          const isRevoked = Boolean(k.revokedAt);
          const isSelected = k.id === selectedKeyId;
          const prefix = k.keyPrefix || k.prefix || 'jk_...';
          const isTest = prefix.startsWith('jk_test_');

          return (
            <div
              key={k.id}
              onClick={() => onSelectKey(k)}
              className={cn(
                'rounded-lg border border-border bg-surface p-3 space-y-2.5 cursor-pointer transition-colors active:bg-surface-elevated',
                isSelected && 'border-brand/60 bg-surface-elevated/80',
                isRevoked && 'opacity-60'
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold text-xs text-fg truncate">{k.name}</span>
                    <span
                      className={cn(
                        'px-1.5 py-0.5 rounded text-[10px] font-mono font-medium shrink-0',
                        isTest
                          ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                          : 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                      )}
                    >
                      {isTest ? 'test' : 'live'}
                    </span>
                  </div>
                  <div className="font-mono text-[11px] text-fg-secondary flex items-center gap-1.5">
                    <span>{prefix}••••••••</span>
                    <button
                      type="button"
                      onClick={(e) => handleCopy(e, prefix, k.id)}
                      className="p-1 hover:bg-surface-elevated rounded text-fg-muted"
                    >
                      {copiedId === k.id ? (
                        <Check className="h-3 w-3 text-emerald-500" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                    </button>
                  </div>
                </div>

                <StatusBadge status={isRevoked ? 'revoked' : 'active'} />
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px] pt-1 border-t border-border/60">
                <div>
                  <span className="text-fg-muted">Created: </span>
                  <span className="text-fg-secondary">
                    {k.createdAt ? formatRelativeTime(k.createdAt) : '—'}
                  </span>
                </div>
                <div>
                  <span className="text-fg-muted">Last used: </span>
                  <span className="text-fg-secondary">
                    {k.lastUsedAt ? formatRelativeTime(k.lastUsedAt) : 'Never'}
                  </span>
                </div>
              </div>

              {!isRevoked && (
                <div className="flex items-center justify-end gap-2 pt-1 border-t border-border/40">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRotateKey(k);
                    }}
                    className="h-7 text-xs"
                  >
                    <RotateCw className="h-3 w-3 mr-1 text-warning" />
                    Rotate
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRevokeKey(k);
                    }}
                    className="h-7 text-xs text-danger hover:bg-danger/10"
                  >
                    <Trash2 className="h-3 w-3 mr-1" />
                    Revoke
                  </Button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
