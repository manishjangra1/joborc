'use client';

import * as React from 'react';
import { useState, useMemo, useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { MetricStrip, type MetricItem } from '@/components/ui/metric-strip';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { controlSurfaceClass } from '@/components/ui/control-styles';
import { formatNumber } from '@/lib/format';
import { apiKeysCopy } from '@/config/observe-manage';
import { operateCopy } from '@/config/operate';
import { ApiError, apiKeysApi } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';
import { PageHeader } from '@/components/ui/page-header';
import { FilterBar } from '@/components/ui/filter-bar';
import { ErrorState } from '@/components/ui/error-state';
import { useTenant } from '@/components/providers/tenant-provider';
import { cn } from '@/lib/utils';
import {
  KeyRound,
  Plus,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';

import { ApiKeyRow, ApiKeyEnvironment } from './types';
import { ApiKeysTable } from './api-keys-table';
import { CreateApiKeyPanel } from './create-api-key-panel';
import { ApiKeyDetailPanel } from './api-key-detail-panel';
import { RotateApiKeyDialog } from './rotate-api-key-dialog';
import { RevokeApiKeyDialog } from './revoke-api-key-dialog';
import { SecretRevealBanner } from '@/components/ui/secret-reveal-banner';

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
    queryKey: queryKeys.apiKeys.all(orgId!, projectId!),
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
        label: apiKeysCopy.summary.activeKeys,
        value: formatNumber(active),
        hint: `${active} of ${total} credentials`,
      },
      {
        label: apiKeysCopy.summary.totalCredentials,
        value: formatNumber(total),
        hint: apiKeysCopy.summary.machineApiKeys,
      },
      {
        label: apiKeysCopy.summary.used30d,
        value: formatNumber(recentlyUsed),
        hint: apiKeysCopy.summary.activeSdkTraffic,
      },
      {
        label: apiKeysCopy.summary.revoked,
        value: formatNumber(revoked),
        hint: revoked === 0 ? apiKeysCopy.summary.cleanPosture : `${revoked} invalidated`,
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
          title: apiKeysCopy.reveal.createdTitle,
          description: apiKeysCopy.reveal.createdDescription,
        });
      }
      setCreateOpen(false);
      setFormError(null);
      void queryClient.invalidateQueries({ queryKey: queryKeys.apiKeys.all(orgId!, projectId!) });
    },
    onError: (err: unknown) => {
      setFormError(err instanceof ApiError ? err.userMessage : apiKeysCopy.dialog.failedCreateError);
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
      void queryClient.invalidateQueries({ queryKey: queryKeys.apiKeys.all(orgId!, projectId!) });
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
          title: apiKeysCopy.reveal.rotatedTitle,
          description: apiKeysCopy.reveal.rotatedDescription,
        });
      }
      if (selectedKey && selectedKey.id === keyId) {
        setSelectedKey(null);
      }
      setRotateTarget(null);
      void queryClient.invalidateQueries({ queryKey: queryKeys.apiKeys.all(orgId!, projectId!) });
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

  // Close panel on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (createOpen) setCreateOpen(false);
        else if (selectedKey) setSelectedKey(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [createOpen, selectedKey]);

  const hasSidePanel = Boolean(createOpen || effectiveSelectedKey);

  return (
    <div className="flex items-stretch gap-5 w-full h-[calc(100vh-var(--joborc-topbar-height)-3rem)] overflow-hidden">
      {/* Left Column: Page Header, Metric Strip, Filter Bar, and API Keys Table */}
      <div className="min-w-0 flex-1 h-full flex flex-col space-y-3">
        <div className="shrink-0">
          <PageHeader
            title={apiKeysCopy.page.title}
            description={apiKeysCopy.page.description}
            actions={
              <>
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
              </>
            }
          />
        </div>

        {/* Secret Reveal Banner (One-time Display) */}
        {revealedSecret && (
          <div className="shrink-0">
            <SecretRevealBanner
              secret={revealedSecret.secret}
              keyName={revealedSecret.keyName}
              title={revealedSecret.title}
              description={revealedSecret.description}
              onDismiss={() => setRevealedSecret(null)}
            />
          </div>
        )}

        {/* Summary Metric Strip */}
        <div className="shrink-0">
          {keysQuery.isLoading ? (
            <Skeleton className="h-16 w-full rounded-lg" />
          ) : (
            <MetricStrip metrics={metricItems} />
          )}
        </div>

        {/* Unified Search & Status Filter Toolbar */}
        <div className="shrink-0">
          <FilterBar>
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
          </FilterBar>
        </div>

        {/* Master Table Pane */}
        <section className="flex-1 min-h-0 rounded-lg border border-border bg-surface overflow-hidden flex flex-col">
          {keysQuery.isLoading ? (
            <div className="space-y-2 p-4 flex-1 overflow-hidden">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
            </div>
          ) : keysQuery.isError ? (
            <ErrorState
              error={keysQuery.error}
              onRetry={() => void keysQuery.refetch()}
              compact
              className="m-4"
            />
          ) : filteredKeys.length === 0 && keys.length === 0 ? (
            <div className="p-8 text-center flex-1 flex items-center justify-center">
              <EmptyState
                embedded
                icon={<KeyRound className="h-8 w-8" />}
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
            <div className="p-8 text-center flex-1 flex items-center justify-center">
              <EmptyState
                embedded
                icon={<KeyRound className="h-8 w-8 text-fg-muted" />}
                title={apiKeysCopy.empty.noMatchTitle}
                description={apiKeysCopy.empty.noMatchDescription}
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
                    {apiKeysCopy.empty.resetFilters}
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

      {/* Right-Side Panel: Full height level with header, smoothly animated */}
      <AnimatePresence>
        {hasSidePanel && (
          <motion.aside
            key={
              createOpen
                ? 'create-api-key-panel'
                : `detail-${effectiveSelectedKey?.id}`
            }
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="shrink-0 h-full w-[440px] xl:w-[480px] 2xl:w-[520px] max-w-[520px] overflow-hidden"
          >
            <div className="w-full h-full">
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

