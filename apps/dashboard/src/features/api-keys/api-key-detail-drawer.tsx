'use client';

import * as React from 'react';
import { useState } from 'react';
import { Drawer } from '@/components/ui/drawer';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/status-badge';
import { Badge } from '@/components/ui/badge';
import { ApiKeyRow } from './types';
import { getScopeDef, SCOPE_CATEGORIES } from './scopes-catalog';
import { formatRelativeTime } from '@/lib/format';
import {
  KeyRound,
  RotateCw,
  Trash2,
  Copy,
  Check,
  Shield,
  Clock,
  User,
  Terminal,
  ExternalLink,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface ApiKeyDetailDrawerProps {
  open: boolean;
  apiKey: ApiKeyRow | null;
  onClose: () => void;
  onRotate: (key: ApiKeyRow) => void;
  onRevoke: (key: ApiKeyRow) => void;
}

export function ApiKeyDetailDrawer({
  open,
  apiKey,
  onClose,
  onRotate,
  onRevoke,
}: ApiKeyDetailDrawerProps) {
  const [copiedPrefix, setCopiedPrefix] = useState(false);
  const [copiedId, setCopiedId] = useState(false);

  if (!apiKey) return null;

  const isRevoked = Boolean(apiKey.revokedAt);
  const prefix = apiKey.keyPrefix || apiKey.prefix || 'jk_...';
  const isTest = prefix.startsWith('jk_test_');
  const envLabel = isTest ? 'Test' : 'Live';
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
    <Drawer
      open={open}
      onClose={onClose}
      size="lg"
      title={
        <div className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-brand" />
          <span className="font-semibold text-fg">{apiKey.name}</span>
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
      }
      description={`Credential ID: ${apiKey.id}`}
    >
      <div className="space-y-5 text-xs">
        {/* Credential Metadata Card */}
        <div className="rounded-lg border border-border bg-surface-elevated/40 p-4 space-y-3">
          <div className="text-[11px] font-semibold text-fg tracking-tight uppercase text-fg-muted">
            Credential Metadata
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
            {/* Safe Key Representation */}
            <div className="space-y-1">
              <span className="text-[11px] text-fg-muted">Key Identifier</span>
              <div className="flex items-center gap-1.5 font-mono text-[11px] text-fg bg-surface px-2.5 py-1.5 rounded border border-border">
                <span className="truncate">{prefix}••••••••</span>
                <button
                  type="button"
                  onClick={() => handleCopy(prefix, 'prefix')}
                  className="ml-auto text-fg-muted hover:text-fg transition-colors shrink-0"
                  title="Copy key prefix"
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
              <span className="text-[11px] text-fg-muted">Internal ID</span>
              <div className="flex items-center gap-1.5 font-mono text-[11px] text-fg bg-surface px-2.5 py-1.5 rounded border border-border">
                <span className="truncate">{apiKey.id}</span>
                <button
                  type="button"
                  onClick={() => handleCopy(apiKey.id, 'id')}
                  className="ml-auto text-fg-muted hover:text-fg transition-colors shrink-0"
                  title="Copy key ID"
                >
                  {copiedId ? (
                    <Check className="h-3.5 w-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>

            {/* Created At */}
            <div className="space-y-0.5">
              <span className="text-[11px] text-fg-muted">Created</span>
              <div className="text-fg font-medium">
                {apiKey.createdAt ? (
                  <>
                    <span>{formatRelativeTime(apiKey.createdAt)}</span>
                    <span className="text-[10px] text-fg-muted font-mono ml-1.5 block sm:inline">
                      ({new Date(apiKey.createdAt).toLocaleString()})
                    </span>
                  </>
                ) : (
                  '—'
                )}
              </div>
            </div>

            {/* Last Used At */}
            <div className="space-y-0.5">
              <span className="text-[11px] text-fg-muted">Last Used</span>
              <div className="text-fg font-medium">
                {apiKey.lastUsedAt ? (
                  <>
                    <span>{formatRelativeTime(apiKey.lastUsedAt)}</span>
                    <span className="text-[10px] text-fg-muted font-mono ml-1.5 block sm:inline">
                      ({new Date(apiKey.lastUsedAt).toLocaleString()})
                    </span>
                  </>
                ) : (
                  <span className="text-fg-muted">Never</span>
                )}
              </div>
            </div>

            {/* Revoked At (if applicable) */}
            {isRevoked && (
              <div className="space-y-0.5 sm:col-span-2 text-danger">
                <span className="text-[11px] text-danger/80">Revoked</span>
                <div className="font-medium">
                  {apiKey.revokedAt ? (
                    <>
                      <span>{formatRelativeTime(apiKey.revokedAt)}</span>
                      <span className="text-[10px] text-danger/70 font-mono ml-1.5">
                        ({new Date(apiKey.revokedAt).toLocaleString()})
                      </span>
                    </>
                  ) : (
                    'Revoked'
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Scopes & Permissions Matrix */}
        <div className="rounded-lg border border-border bg-surface p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 font-semibold text-fg tracking-tight">
              <Shield className="h-4 w-4 text-brand" />
              <span>Assigned Scopes ({scopes.length})</span>
            </div>
            <span className="text-[10px] text-fg-muted font-mono">
              {scopes.length} active permissions
            </span>
          </div>

          <div className="space-y-3">
            {SCOPE_CATEGORIES.map((cat) => {
              const activeInCat = cat.scopes.filter((s) => scopes.includes(s.id));
              if (activeInCat.length === 0) return null;

              return (
                <div key={cat.category} className="space-y-1.5">
                  <div className="text-[11px] font-medium text-fg-muted">{cat.category}</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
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
              <div className="text-fg-muted py-2 text-center text-xs">No scopes assigned</div>
            )}
          </div>
        </div>

        {/* Integration Example */}
        <div className="rounded-lg border border-border bg-surface p-4 space-y-2.5">
          <div className="flex items-center gap-1.5 font-semibold text-fg tracking-tight">
            <Terminal className="h-4 w-4 text-fg-muted" />
            <span>Developer Integration</span>
          </div>

          <p className="text-[11px] text-fg-muted">
            Authenticate HTTP API or Worker SDK requests by passing the secret in the Authorization header:
          </p>

          <pre className="rounded bg-surface-elevated p-3 font-mono text-[11px] text-fg-secondary overflow-x-auto leading-relaxed border border-border">
            {`# Example curl authentication
curl -X GET "https://api.jobinn.dev/v1/projects/${apiKey.projectId || '{project_id}'}/jobs" \\
  -H "Authorization: Bearer <YOUR_API_KEY>" \\
  -H "Content-Type: application/json"`}
          </pre>
        </div>

        {/* Lifecycle Actions */}
        {!isRevoked && (
          <div className="flex items-center justify-between border-t border-border pt-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                onClose();
                onRotate(apiKey);
              }}
              className="text-xs"
            >
              <RotateCw className="h-3.5 w-3.5 mr-1.5 text-warning" />
              Rotate key
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                onClose();
                onRevoke(apiKey);
              }}
              className="text-xs text-danger hover:bg-danger/10 hover:border-danger/40"
            >
              <Trash2 className="h-3.5 w-3.5 mr-1.5" />
              Revoke key
            </Button>
          </div>
        )}
      </div>
    </Drawer>
  );
}
