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
import { apiKeysCopy } from '@/config/observe-manage';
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
    <div className="h-full flex flex-col min-h-0">
      {/* Desktop & Tablet Table */}
      <div className="hidden sm:flex flex-1 min-h-0 overflow-auto overscroll-contain">
        <Table className="min-w-[680px] border-separate border-spacing-0" containerClassName="overflow-visible">
          <TableHeader className="sticky top-0 z-10 bg-surface border-b border-border/80 shadow-xs">
            <TableRow className="border-b border-border/80 hover:bg-transparent">
              <TableHead className="text-[11px] font-mono uppercase tracking-wider text-fg-muted">{apiKeysCopy.columns.name}</TableHead>
              <TableHead className="text-[11px] font-mono uppercase tracking-wider text-fg-muted">{apiKeysCopy.columns.prefix}</TableHead>
              <TableHead className="text-[11px] font-mono uppercase tracking-wider text-fg-muted">{apiKeysCopy.columns.scopes}</TableHead>
              <TableHead className="text-[11px] font-mono uppercase tracking-wider text-fg-muted">{apiKeysCopy.columns.created}</TableHead>
              <TableHead className="text-[11px] font-mono uppercase tracking-wider text-fg-muted">{apiKeysCopy.columns.lastUsed}</TableHead>
              <TableHead className="text-[11px] font-mono uppercase tracking-wider text-fg-muted">{apiKeysCopy.columns.status}</TableHead>
              <TableHead className="text-right text-[11px] font-mono uppercase tracking-wider text-fg-muted">{apiKeysCopy.columns.actions}</TableHead>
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
                    'group cursor-pointer transition-colors hover:bg-surface-elevated/60',
                    isSelected && 'bg-surface-elevated/80 font-medium',
                    isRevoked && 'opacity-60'
                  )}
                >
                  {/* Name + Environment Tag */}
                  <TableCell>
                    <div className="flex items-center gap-1.5 whitespace-nowrap">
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
                  <TableCell>
                    <div className="flex items-center gap-1 font-mono text-[11px] text-fg-secondary whitespace-nowrap">
                      <span className="text-fg font-medium">{prefix}</span>
                      <span className="text-fg-muted">••••••••</span>
                      <button
                        type="button"
                        onClick={(e) => handleCopy(e, prefix, k.id)}
                        className="opacity-0 group-hover:opacity-100 p-0.5 hover:bg-surface-elevated rounded text-fg-muted hover:text-fg transition-all cursor-pointer"
                        title={apiKeysCopy.table.copyPrefix}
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
                  <TableCell>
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
                  <TableCell className="font-mono text-[11px] text-fg-muted whitespace-nowrap">
                    {k.createdAt ? formatRelativeTime(k.createdAt) : '—'}
                  </TableCell>

                  {/* Last Used */}
                  <TableCell className="whitespace-nowrap">
                    {k.lastUsedAt ? (
                      <span className="text-fg-secondary font-mono text-[11px]">
                        {formatRelativeTime(k.lastUsedAt)}
                      </span>
                    ) : (
                      <span className="text-fg-muted text-[11px]">{apiKeysCopy.table.never}</span>
                    )}
                  </TableCell>

                  {/* Status */}
                  <TableCell className="whitespace-nowrap">
                    <StatusBadge status={isRevoked ? 'revoked' : 'active'} />
                  </TableCell>

                  {/* Actions */}
                  <TableCell className="text-right whitespace-nowrap">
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
                            className="h-6 px-1.5 text-[11px] text-fg-muted hover:text-warning"
                            title={apiKeysCopy.table.rotate}
                          >
                            <RotateCw className="h-3 w-3 mr-1" />
                            {apiKeysCopy.table.rotate}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={isRevokePending}
                            onClick={(e) => {
                              e.stopPropagation();
                              onRevokeKey(k);
                            }}
                            className="h-6 px-1.5 text-[11px] text-danger/80 hover:text-danger hover:bg-danger/10"
                            title={apiKeysCopy.table.revoke}
                          >
                            <Trash2 className="h-3 w-3 mr-1" />
                            {apiKeysCopy.table.revoke}
                          </Button>
                        </>
                      ) : (
                        <span className="text-[11px] text-fg-muted px-1.5 py-0.5">{apiKeysCopy.table.revoked}</span>
                      )}
                      <ChevronRight className="h-3.5 w-3.5 text-fg-muted group-hover:text-fg transition-colors shrink-0" />
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {/* Mobile Card List (<640px) */}
      <div className="sm:hidden flex-1 min-h-0 overflow-auto space-y-2 p-2">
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
                      title={apiKeysCopy.table.copyPrefix}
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
                  <span className="text-fg-muted">{apiKeysCopy.columns.created}: </span>
                  <span className="text-fg-secondary">
                    {k.createdAt ? formatRelativeTime(k.createdAt) : '—'}
                  </span>
                </div>
                <div>
                  <span className="text-fg-muted">{apiKeysCopy.columns.lastUsed}: </span>
                  <span className="text-fg-secondary">
                    {k.lastUsedAt ? formatRelativeTime(k.lastUsedAt) : apiKeysCopy.table.never}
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
                    {apiKeysCopy.table.rotate}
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
                    {apiKeysCopy.table.revoke}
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

