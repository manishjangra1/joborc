'use client';

import * as React from 'react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/status-badge';
import { apiKeysCopy } from '@/config/observe-manage';
import { ApiKeyRow } from './types';
import { SCOPE_CATEGORIES } from './scopes-catalog';
import { formatRelativeTime } from '@/lib/format';
import {
  KeyRound,
  RotateCw,
  Trash2,
  Copy,
  Check,
  Shield,
  Terminal,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface ApiKeyDetailPanelProps {
  apiKey: ApiKeyRow;
  onClose: () => void;
  onRotate: (key: ApiKeyRow) => void;
  onRevoke: (key: ApiKeyRow) => void;
  isRotatePending?: boolean;
  isRevokePending?: boolean;
}

export function ApiKeyDetailPanel({
  apiKey,
  onClose,
  onRotate,
  onRevoke,
  isRotatePending = false,
  isRevokePending = false,
}: ApiKeyDetailPanelProps) {
  const [copiedPrefix, setCopiedPrefix] = useState(false);
  const [copiedId, setCopiedId] = useState(false);

  const isRevoked = Boolean(apiKey.revokedAt);
  const prefix = apiKey.keyPrefix || apiKey.prefix || 'jk_...';
  const isTest = prefix.startsWith('jk_test_');
  const envLabel = isTest ? 'test' : 'live';
  const scopes = Array.isArray(apiKey.scopes) ? apiKey.scopes : [];

  const handleCopy = (text: string, type: 'prefix' | 'id') => {
    void navigator.clipboard.writeText(text);
    if (type === 'prefix') {
      setCopiedPrefix(true);
      setTimeout(() => setCopiedPrefix(false), 1500);
    } else {
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 1500);
    }
  };

  return (
    <div className="h-full flex flex-col rounded-lg border border-border bg-surface text-fg overflow-hidden shadow-sm">
      {/* Pinned Header */}
      <div className="shrink-0 flex items-center justify-between border-b border-border/80 p-3.5 bg-surface-elevated/20">
        <div className="flex items-center gap-2 min-w-0 pr-2">
          <KeyRound className="h-4 w-4 text-brand shrink-0" />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h3 className="text-sm font-semibold tracking-tight text-fg truncate">
                {apiKey.name}
              </h3>
              <span
                className={cn(
                  'px-1.5 py-0.5 rounded text-[10px] font-mono font-medium',
                  isTest
                    ? 'bg-amber-500/10 text-amber-500 border border-amber-500/30'
                    : 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/30'
                )}
              >
                {envLabel}
              </span>
              <StatusBadge status={isRevoked ? 'revoked' : 'active'} />
            </div>
            <p className="text-[11px] text-fg-muted font-mono truncate">ID: {apiKey.id}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="rounded p-1 text-fg-muted hover:bg-surface-elevated hover:text-fg transition-colors shrink-0"
          aria-label="Close panel"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Body Content with internal vertical scroll */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 space-y-4">
        {/* Credential Metadata Box */}
        <div className="rounded-lg border border-border bg-surface-elevated/40 p-3.5 space-y-3">
          <div className="text-[11px] font-semibold tracking-tight uppercase text-fg-muted">
            {apiKeysCopy.detail.credentialMetadata}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-0.5 text-xs">
            {/* Key Prefix */}
            <div className="space-y-1">
              <span className="text-[11px] text-fg-muted">{apiKeysCopy.detail.keyPrefix}</span>
              <div className="flex items-center gap-1.5 font-mono text-[11px] text-fg bg-surface px-2.5 py-1.5 rounded border border-border">
                <span className="truncate">{prefix}••••••••</span>
                <button
                  type="button"
                  onClick={() => handleCopy(prefix, 'prefix')}
                  className="ml-auto text-fg-muted hover:text-fg transition-colors shrink-0"
                  title={apiKeysCopy.table.copyPrefix}
                >
                  {copiedPrefix ? (
                    <Check className="h-3.5 w-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>

            {/* Key ID */}
            <div className="space-y-1">
              <span className="text-[11px] text-fg-muted">{apiKeysCopy.detail.internalId}</span>
              <div className="flex items-center gap-1.5 font-mono text-[11px] text-fg bg-surface px-2.5 py-1.5 rounded border border-border">
                <span className="truncate">{apiKey.id}</span>
                <button
                  type="button"
                  onClick={() => handleCopy(apiKey.id, 'id')}
                  className="ml-auto text-fg-muted hover:text-fg transition-colors shrink-0"
                  title={apiKeysCopy.table.copyId}
                >
                  {copiedId ? (
                    <Check className="h-3.5 w-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>

            {/* Created */}
            <div className="space-y-0.5">
              <span className="text-[11px] text-fg-muted">{apiKeysCopy.detail.created}</span>
              <div className="text-fg font-medium">
                {apiKey.createdAt ? (
                  <>
                    <span>{formatRelativeTime(apiKey.createdAt)}</span>
                    <span className="text-[10px] text-fg-muted font-mono ml-1.5 block">
                      {new Date(apiKey.createdAt).toLocaleDateString()}
                    </span>
                  </>
                ) : (
                  '—'
                )}
              </div>
            </div>

            {/* Last Used */}
            <div className="space-y-0.5">
              <span className="text-[11px] text-fg-muted">{apiKeysCopy.detail.lastUsed}</span>
              <div className="text-fg font-medium">
                {apiKey.lastUsedAt ? (
                  <>
                    <span>{formatRelativeTime(apiKey.lastUsedAt)}</span>
                    <span className="text-[10px] text-fg-muted font-mono ml-1.5 block">
                      {new Date(apiKey.lastUsedAt).toLocaleDateString()}
                    </span>
                  </>
                ) : (
                  <span className="text-fg-muted">{apiKeysCopy.detail.never}</span>
                )}
              </div>
            </div>

            {/* Revoked Notice if applicable */}
            {isRevoked && (
              <div className="space-y-0.5 sm:col-span-2 text-danger pt-1 border-t border-danger/20">
                <span className="text-[11px] text-danger/80">{apiKeysCopy.detail.revoked}</span>
                <div className="font-medium text-xs">
                  {apiKey.revokedAt ? (
                    <span>Revoked on {new Date(apiKey.revokedAt).toLocaleString()}</span>
                  ) : (
                    apiKeysCopy.detail.revoked
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Assigned Scopes */}
        <div className="rounded-lg border border-border bg-surface p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 font-semibold text-fg text-xs tracking-tight">
              <Shield className="h-4 w-4 text-brand" />
              <span>{apiKeysCopy.detail.assignedScopes} ({scopes.length})</span>
            </div>
            <span className="text-[10px] text-fg-muted font-mono">
              {scopes.length} {apiKeysCopy.detail.permissions}
            </span>
          </div>

          <div className="space-y-3">
            {SCOPE_CATEGORIES.map((cat) => {
              const activeInCat = cat.scopes.filter((s) => scopes.includes(s.id));
              if (activeInCat.length === 0) return null;

              return (
                <div key={cat.category} className="space-y-1.5">
                  <div className="text-[11px] font-medium text-fg-muted">{cat.category}</div>
                  <div className="grid grid-cols-1 gap-1.5">
                    {activeInCat.map((scope) => (
                      <div
                        key={scope.id}
                        className="rounded border border-border/80 bg-surface-elevated/40 p-2 space-y-0.5"
                      >
                        <div className="font-mono text-[11px] font-medium text-fg">
                          {scope.id}
                        </div>
                        <p className="text-[10px] text-fg-muted leading-tight">
                          {scope.description}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}

            {scopes.length === 0 && (
              <div className="text-fg-muted py-2 text-center text-xs">{apiKeysCopy.detail.noScopesAssigned}</div>
            )}
          </div>
        </div>

        {/* Integration Example */}
        <div className="rounded-lg border border-border bg-surface p-3.5 space-y-2">
          <div className="flex items-center gap-1.5 font-semibold text-fg text-xs tracking-tight">
            <Terminal className="h-4 w-4 text-fg-muted" />
            <span>{apiKeysCopy.detail.developerAuth}</span>
          </div>

          <p className="text-[11px] text-fg-muted">
            {apiKeysCopy.detail.developerAuthDesc}
          </p>

          {(() => {
            const apiBaseUrl =
              (typeof process !== 'undefined' && process.env.NEXT_PUBLIC_API_URL) ||
              (typeof window !== 'undefined' && window.location.origin ? window.location.origin : 'http://localhost:8080');
            const cleanBase = apiBaseUrl.replace(/\/+$/, '');
            return (
              <pre className="rounded bg-surface-elevated p-2.5 font-mono text-[11px] text-fg-secondary overflow-x-auto leading-relaxed border border-border">
                {`curl -X GET "${cleanBase}/v1/projects/${apiKey.projectId || '{projectId}'}/jobs" \\
  -H "Authorization: Bearer <YOUR_API_KEY>"`}
              </pre>
            );
          })()}
        </div>
      </div>

      {/* Pinned Footer Lifecycle Actions */}
      {!isRevoked && (
        <div className="shrink-0 flex items-center justify-between border-t border-border/80 p-3 bg-surface-elevated/20">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onRotate(apiKey)}
            disabled={isRotatePending || isRevokePending}
            className="h-8 gap-1.5 px-3 text-xs font-mono text-fg hover:text-warning"
          >
            <RotateCw className="h-3.5 w-3.5 text-warning" />
            <span>{apiKeysCopy.actions.rotate}</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onRevoke(apiKey)}
            disabled={isRotatePending || isRevokePending}
            className="h-8 gap-1.5 px-3 text-xs font-mono text-danger hover:bg-danger/10 hover:border-danger/40"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>{apiKeysCopy.actions.revoke}</span>
          </Button>
        </div>
      )}
    </div>
  );
}

