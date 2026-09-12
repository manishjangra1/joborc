'use client';

import * as React from 'react';
import { useState, useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { MetricStrip, type MetricItem } from '@/components/ui/metric-strip';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { controlSurfaceClass } from '@/components/ui/control-styles';
import { formatNumber, formatRelativeTime } from '@/lib/format';
import { apiKeysCopy } from '@/config/observe-manage';
import { operateCopy } from '@/config/operate';
import { ApiError, apiKeysApi } from '@/lib/api';
import { useTenant } from '@/components/providers/tenant-provider';
import { cn } from '@/lib/utils';
import {
  KeyRound,
  Plus,
  RefreshCw,
  Search,
  X,
  ShieldAlert,
  Loader2,
} from 'lucide-react';

import { ApiKeyRow, ApiKeyEnvironment } from './types';
import { ApiKeysTable } from './api-keys-table';
import { CreateApiKeyPanel } from './create-api-key-panel';
import { ApiKeyDetailPanel } from './api-key-detail-panel';
import { RotateApiKeyDialog } from './rotate-api-key-dialog';
import { RevokeApiKeyDialog } from './revoke-api-key-dialog';
import { SecretRevealBanner } from './secret-reveal-banner';

function extractPlaintextKey(res: unknown): string | null {
  if (!res || typeof res !== 'object') return null;
  const o = res as Record<string, unknown>;
  if (typeof o.plaintextKey === 'string') return o.plaintextKey;
  if (typeof o.key === 'string') return o.key;
  return null;
}

export function ApiKeysPanel() {
  const { activeOrg, activeProject } = useTenant();
  const queryClient = useQueryClient();
  const orgId = activeOrg?.id;
  const projectId = activeProject?.id;
  const tenant = orgId && projectId ? { orgId, projectId } : null;

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'revoked'>('all');

  // In-Layout Panels & Dialogs State
  const [selectedKey, setSelectedKey] = useState<ApiKeyRow | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [rotateTarget, setRotateTarget] = useState<ApiKeyRow | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<ApiKeyRow | null>(null);

  // Secret Reveal Banner State
  const [revealedSecret, setRevealedSecret] = useState<{
    secret: string;
    keyName?: string;
    title: string;
    description: string;
  } | null>(null);

  // Fetch API keys
  const keysQuery = useQuery({
    queryKey: ['api-keys', orgId, projectId],
    enabled: Boolean(tenant),
    queryFn: async () => (await apiKeysApi.list(tenant!)) as ApiKeyRow[],
  });

  const keys = useMemo(() => keysQuery.data ?? [], [keysQuery.data]);

  // Keep selected key synced with data updates
  const effectiveSelectedKey = useMemo(() => {
    if (!selectedKey) return null;
    return keys.find((k) => k.id === selectedKey.id) ?? selectedKey;
  }, [selectedKey, keys]);

  // Filtered keys
  const filteredKeys = useMemo(() => {
    return keys.filter((k) => {
      const isRevoked = Boolean(k.revokedAt);
      if (statusFilter === 'active' && isRevoked) return false;
      if (statusFilter === 'revoked' && !isRevoked) return false;
      if (!searchQuery.trim()) return true;

      const q = searchQuery.trim().toLowerCase();
      const prefix = k.keyPrefix || k.prefix || '';
      const matchesName = k.name.toLowerCase().includes(q);
      const matchesPrefix = prefix.toLowerCase().includes(q);
      const matchesId = k.id.toLowerCase().includes(q);
      const matchesScopes = (k.scopes || []).some((s) => s.toLowerCase().includes(q));

      return matchesName || matchesPrefix || matchesId || matchesScopes;
    });
  }, [keys, statusFilter, searchQuery]);

  const activeCount = useMemo(() => keys.filter((k) => !k.revokedAt).length, [keys]);
  const revokedCount = useMemo(() => keys.filter((k) => Boolean(k.revokedAt)).length, [keys]);

  // Metric Strip calculation
  const metricItems = useMemo<MetricItem[]>(() => {
    const total = keys.length;
    const active = activeCount;
    const revoked = revokedCount;

    const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const recentlyUsed = keys.filter((k) => {
      if (!k.lastUsedAt) return false;
      const t = new Date(k.lastUsedAt).getTime();
      return !isNaN(t) && t >= thirtyDaysAgo;
    }).length;

    return [
      {
        label: 'Active Keys',
        value: formatNumber(active),
        tone: active > 0 ? 'success' : 'default',
        hint: `${active} of ${total} credentials`,
      },
      {
        label: 'Total Credentials',
        value: formatNumber(total),
        hint: 'Machine API keys',
      },
      {
        label: 'Used (30d)',
        value: formatNumber(recentlyUsed),
        tone: recentlyUsed > 0 ? 'brand' : 'default',
        hint: 'Active SDK traffic',
      },
      {
        label: 'Revoked',
        value: formatNumber(revoked),
        tone: revoked > 0 ? 'default' : 'success',
        hint: revoked === 0 ? 'Clean security posture' : `${revoked} invalidated`,
      },
    ];
  }, [keys, activeCount, revokedCount]);

  // Create Key Mutation
  const createMutation = useMutation({
    mutationFn: async (data: { name: string; env: ApiKeyEnvironment; scopes: string[] }) => {
      if (!tenant) throw new ApiError('Organization and project are required', 400);
      return apiKeysApi.create({
        ...tenant,
        data: {
          name: data.name,
          scopes: data.scopes,
        },
      });
    },
    onSuccess: (res, variables) => {
      const secret = extractPlaintextKey(res);
      if (secret) {
        setRevealedSecret({
          secret,
          keyName: variables.name,
          title: 'API key created successfully',
          description:
            'Store this secret in your environment configuration (.env) or secrets manager. You will not be able to view it again after dismissing.',
        });
      }
      setCreateOpen(false);
      setFormError(null);
      void queryClient.invalidateQueries({ queryKey: ['api-keys', orgId, projectId] });
    },
    onError: (err: unknown) => {
      setFormError(err instanceof ApiError ? err.userMessage : 'Failed to create API key.');
    },
  });

  // Revoke Key Mutation
  const revokeMutation = useMutation({
    mutationFn: async (keyId: string) => {
      if (!tenant) throw new ApiError('Organization and project are required', 400);
      return apiKeysApi.revoke(keyId, tenant);
    },
    onSuccess: () => {
      if (selectedKey && revokeTarget && selectedKey.id === revokeTarget.id) {
        setSelectedKey(null);
      }
      setRevokeTarget(null);
      void queryClient.invalidateQueries({ queryKey: ['api-keys', orgId, projectId] });
    },
  });

  // Rotate Key Mutation
  const rotateMutation = useMutation({
    mutationFn: async (keyId: string) => {
      if (!tenant) throw new ApiError('Organization and project are required', 400);
      return apiKeysApi.rotate(keyId, tenant, { revokeExisting: true });
    },
    onSuccess: (res, keyId) => {
      const secret = extractPlaintextKey(res);
      if (secret) {
        setRevealedSecret({
          secret,
          keyName: rotateTarget?.name ? `${rotateTarget.name} (Rotated)` : 'Rotated Key',
          title: 'API key rotated successfully',
          description:
            'Your new API key secret is ready. The previous credential has been revoked immediately per rotation security policy.',
        });
      }
      if (selectedKey && selectedKey.id === keyId) {
        setSelectedKey(null);
      }
      setRotateTarget(null);
      void queryClient.invalidateQueries({ queryKey: ['api-keys', orgId, projectId] });
    },
  });

  const handleOpenCreate = () => {
    setSelectedKey(null);
    setCreateOpen(true);
    setFormError(null);
  };

  const handleSelectKey = (key: ApiKeyRow) => {
    setCreateOpen(false);
    setSelectedKey((prev) => (prev?.id === key.id ? null : key));
  };

  const hasSidePanel = Boolean(createOpen || effectiveSelectedKey);

  return (
    <div className="space-y-4">
      {/* Header */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-border/80 pb-3">
        <div>
          <div className="flex items-center gap-2 text-xs text-fg-muted font-mono mb-0.5">
            <span>app</span>
            <span>/</span>
            <span>settings</span>
            <span>/</span>
            <span className="text-fg-secondary">api-keys</span>
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-fg">
            {apiKeysCopy.page.title}
          </h1>
          <p className="text-xs text-fg-muted">
            {apiKeysCopy.page.description}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void keysQuery.refetch()}
            disabled={keysQuery.isFetching}
            className="h-8 gap-1.5 px-2.5 text-xs font-mono"
          >
            <RefreshCw
              className={cn(
                'h-3 w-3',
                keysQuery.isFetching ? 'animate-spin text-brand' : 'text-fg-muted'
              )}
            />
            <span>{keysQuery.isFetching ? 'Syncing…' : operateCopy.common.refresh}</span>
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={handleOpenCreate}
            className="h-8 gap-1.5 px-3 text-xs font-medium"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{apiKeysCopy.actions.create}</span>
          </Button>
        </div>
      </header>

      {/* Secret Reveal Banner (One-time Display) */}
      {revealedSecret && (
        <SecretRevealBanner
          secret={revealedSecret.secret}
          keyName={revealedSecret.keyName}
          title={revealedSecret.title}
          description={revealedSecret.description}
          onDismiss={() => setRevealedSecret(null)}
        />
      )}

      {/* Summary Metric Strip */}
      {keysQuery.isLoading ? (
        <Skeleton className="h-16 w-full rounded-lg" />
      ) : (
        <MetricStrip metrics={metricItems} />
      )}

      {/* Unified Search & Status Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-lg border border-border bg-surface p-2">
        <div className="flex flex-1 flex-wrap items-center gap-2 min-w-[280px]">
          {/* Search */}
          <div className="relative flex-1 min-w-[180px] max-w-sm">
            <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-fg-muted" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search keys by name, prefix, scope, ID…"
              className={cn(
                controlSurfaceClass,
                'h-8 w-full pl-8 pr-3 text-xs text-fg placeholder:text-fg-muted font-mono'
              )}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-fg-muted hover:text-fg"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

          {/* Status Filter */}
          <div className="inline-flex rounded-md border border-border bg-surface-elevated p-0.5">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={cn(
                'rounded px-2.5 py-1 text-xs font-medium transition-colors',
                statusFilter === 'all'
                  ? 'bg-surface text-fg font-semibold shadow-xs'
                  : 'text-fg-muted hover:text-fg'
              )}
            >
              All ({keys.length})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('active')}
              className={cn(
                'rounded px-2.5 py-1 text-xs font-medium transition-colors',
                statusFilter === 'active'
                  ? 'bg-surface text-fg font-semibold shadow-xs'
                  : 'text-fg-muted hover:text-fg'
              )}
            >
              Active ({activeCount})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('revoked')}
              className={cn(
                'rounded px-2.5 py-1 text-xs font-medium transition-colors',
                statusFilter === 'revoked'
                  ? 'bg-surface text-fg font-semibold shadow-xs'
                  : 'text-fg-muted hover:text-fg'
              )}
            >
              Revoked ({revokedCount})
            </button>
          </div>
        </div>
      </div>

      {/* Split Master-Detail Layout */}
      <div className="flex flex-col lg:flex-row items-start gap-4 w-full">
        {/* Master Table Pane */}
        <div className="min-w-0 flex-1 w-full">
          <section className="rounded-lg border border-border bg-surface overflow-hidden">
            {keysQuery.isLoading ? (
              <div className="space-y-2 p-4">
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
              </div>
            ) : keysQuery.isError ? (
              <div className="p-6 text-center space-y-3">
                <ShieldAlert className="h-8 w-8 text-danger mx-auto" />
                <p className="text-sm font-medium text-danger">
                  {keysQuery.error instanceof ApiError
                    ? keysQuery.error.userMessage
                    : 'Failed to load API keys.'}
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void keysQuery.refetch()}
                  className="h-8 text-xs font-mono"
                >
                  {operateCopy.common.retry}
                </Button>
              </div>
            ) : filteredKeys.length === 0 && keys.length === 0 ? (
              <div className="p-4 text-center">
                <EmptyState
                  embedded
                  icon={<KeyRound className="h-8 w-8 text-brand" />}
                  title={apiKeysCopy.empty.title}
                  description={apiKeysCopy.empty.description}
                  action={
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={handleOpenCreate}
                      className="h-8 text-xs font-medium"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>{apiKeysCopy.actions.create}</span>
                    </Button>
                  }
                />
              </div>
            ) : filteredKeys.length === 0 ? (
              <div className="p-4 text-center">
                <EmptyState
                  embedded
                  icon={<KeyRound className="h-8 w-8 text-fg-muted" />}
                  title="No API keys match your filter"
                  description="Try adjusting your search query or status filter."
                  action={
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSearchQuery('');
                        setStatusFilter('all');
                      }}
                      className="h-8 text-xs font-mono"
                    >
                      Reset filters
                    </Button>
                  }
                />
              </div>
            ) : (
              <ApiKeysTable
                keys={filteredKeys}
                selectedKeyId={effectiveSelectedKey?.id}
                onSelectKey={handleSelectKey}
                onRotateKey={(k) => setRotateTarget(k)}
                onRevokeKey={(k) => setRevokeTarget(k)}
                isRotatePending={rotateMutation.isPending}
                isRevokePending={revokeMutation.isPending}
              />
            )}
          </section>
        </div>

        {/* In-Layout Right Side Panel (Smooth slide in without overlay) */}
        <AnimatePresence>
          {hasSidePanel && (
            <motion.aside
              key={
                createOpen
                  ? 'create-api-key-panel'
                  : `detail-${effectiveSelectedKey?.id}`
              }
              initial={{ width: 0, opacity: 0, x: 32 }}
              animate={{ width: 'auto', opacity: 1, x: 0 }}
              exit={{ width: 0, opacity: 0, x: 32 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="shrink-0 overflow-hidden sticky top-[calc(var(--jobinn-topbar-height,3.5rem)+1rem)] w-full lg:w-auto"
            >
              <div className="w-full lg:w-[480px] xl:w-[540px] 2xl:w-[580px]">
                {createOpen ? (
                  <CreateApiKeyPanel
                    onClose={() => setCreateOpen(false)}
                    onSubmit={async (data) => {
                      await createMutation.mutateAsync(data);
                    }}
                    isPending={createMutation.isPending}
                    formError={formError}
                  />
                ) : effectiveSelectedKey ? (
                  <ApiKeyDetailPanel
                    apiKey={effectiveSelectedKey}
                    onClose={() => setSelectedKey(null)}
                    onRotate={(k) => setRotateTarget(k)}
                    onRevoke={(k) => setRevokeTarget(k)}
                    isRotatePending={rotateMutation.isPending}
                    isRevokePending={revokeMutation.isPending}
                  />
                ) : null}
              </div>
            </motion.aside>
          )}
        </AnimatePresence>
      </div>

      {/* Rotate Confirmation Dialog */}
      <RotateApiKeyDialog
        open={Boolean(rotateTarget)}
        apiKey={rotateTarget}
        onClose={() => setRotateTarget(null)}
        onConfirm={async (id) => {
          await rotateMutation.mutateAsync(id);
        }}
        isPending={rotateMutation.isPending}
      />

      {/* Revoke Confirmation Dialog */}
      <RevokeApiKeyDialog
        open={Boolean(revokeTarget)}
        apiKey={revokeTarget}
        onClose={() => setRevokeTarget(null)}
        onConfirm={async (id) => {
          await revokeMutation.mutateAsync(id);
        }}
        isPending={revokeMutation.isPending}
      />
    </div>
  );
}
