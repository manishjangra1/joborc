'use client';

import * as React from 'react';
import { useState, useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { KeyRound, Plus, RefreshCw, ShieldAlert, Key, CheckCircle2, Clock } from 'lucide-react';
import { PageFrame } from '@jobinn/ui';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { ApiError, apiKeysApi } from '@/lib/api';
import { useTenant } from '@/components/providers/tenant-provider';
import { apiKeysCopy } from '@/config/observe-manage';

import { ApiKeyRow, ApiKeyEnvironment } from './types';
import { ApiKeysTable } from './api-keys-table';
import { CreateApiKeyDialog } from './create-api-key-dialog';
import { RotateApiKeyDialog } from './rotate-api-key-dialog';
import { RevokeApiKeyDialog } from './revoke-api-key-dialog';
import { ApiKeyRevealModal } from './api-key-reveal-modal';
import { ApiKeyDetailDrawer } from './api-key-detail-drawer';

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

  // Modals & Panels State
  const [createOpen, setCreateOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [rotateTarget, setRotateTarget] = useState<ApiKeyRow | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<ApiKeyRow | null>(null);
  const [selectedKey, setSelectedKey] = useState<ApiKeyRow | null>(null);

  // Secret Reveal Modal State
  const [revealedSecret, setRevealedSecret] = useState<string | null>(null);
  const [revealedKeyName, setRevealedKeyName] = useState<string | undefined>(undefined);

  // Fetch API keys
  const keysQuery = useQuery({
    queryKey: ['api-keys', orgId, projectId],
    enabled: Boolean(tenant),
    queryFn: async () => (await apiKeysApi.list(tenant!)) as ApiKeyRow[],
  });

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
      const key = extractPlaintextKey(res);
      if (key) {
        setRevealedSecret(key);
        setRevealedKeyName(variables.name);
      }
      setCreateOpen(false);
      setFormError(null);
      void queryClient.invalidateQueries({ queryKey: ['api-keys', orgId, projectId] });
    },
    onError: (err: unknown) => {
      setFormError(err instanceof ApiError ? err.userMessage : 'Failed to create API key');
    },
  });

  // Revoke Key Mutation
  const revokeMutation = useMutation({
    mutationFn: async (keyId: string) => {
      if (!tenant) throw new ApiError('Organization and project are required', 400);
      return apiKeysApi.revoke(keyId, tenant);
    },
    onSuccess: () => {
      setRevokeTarget(null);
      if (selectedKey && revokeTarget && selectedKey.id === revokeTarget.id) {
        setSelectedKey(null);
      }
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
      const key = extractPlaintextKey(res);
      if (key) {
        setRevealedSecret(key);
        setRevealedKeyName(rotateTarget?.name ? `${rotateTarget.name} (Rotated)` : 'Rotated Key');
      }
      setRotateTarget(null);
      if (selectedKey && selectedKey.id === keyId) {
        setSelectedKey(null);
      }
      void queryClient.invalidateQueries({ queryKey: ['api-keys', orgId, projectId] });
    },
  });

  const keys = useMemo(() => keysQuery.data ?? [], [keysQuery.data]);

  // Summary Metrics (Derived from actual backend data)
  const metrics = useMemo(() => {
    const total = keys.length;
    const active = keys.filter((k) => !k.revokedAt).length;
    const revoked = keys.filter((k) => Boolean(k.revokedAt)).length;
    const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const recentlyUsed = keys.filter((k) => {
      if (!k.lastUsedAt) return false;
      const t = new Date(k.lastUsedAt).getTime();
      return !isNaN(t) && t >= thirtyDaysAgo;
    }).length;

    return { total, active, revoked, recentlyUsed };
  }, [keys]);

  if (!orgId || !projectId) {
    return (
      <EmptyState
        icon={<KeyRound className="h-8 w-8" />}
        title={!orgId ? apiKeysCopy.gate.orgTitle : apiKeysCopy.gate.projectTitle}
        description={apiKeysCopy.gate.description}
      />
    );
  }

  return (
    <PageFrame
      title={apiKeysCopy.page.title}
      description={apiKeysCopy.page.description}
      breadcrumbs={[
        { label: 'Home', href: '/app' },
        { label: 'Settings', href: '/app/settings' },
        { label: apiKeysCopy.page.title },
      ]}
      actions={
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void keysQuery.refetch()}
            disabled={keysQuery.isFetching}
            className="h-8 text-xs font-medium"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 mr-1.5 ${keysQuery.isFetching ? 'animate-spin' : ''}`}
            />
            {apiKeysCopy.actions.refresh}
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setCreateOpen(true)}
            className="h-8 text-xs font-medium"
          >
            <Plus className="h-3.5 w-3.5 mr-1.5" />
            {apiKeysCopy.actions.create}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Compact Developer Metrics Strip */}
        {keys.length > 0 && !keysQuery.isLoading && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div className="rounded-lg border border-border bg-surface p-3 space-y-1">
              <div className="flex items-center justify-between text-xs text-fg-muted">
                <span>Active Keys</span>
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
              </div>
              <div className="text-lg font-semibold font-mono text-fg">{metrics.active}</div>
            </div>

            <div className="rounded-lg border border-border bg-surface p-3 space-y-1">
              <div className="flex items-center justify-between text-xs text-fg-muted">
                <span>Total Credentials</span>
                <Key className="h-3.5 w-3.5 text-fg-muted" />
              </div>
              <div className="text-lg font-semibold font-mono text-fg">{metrics.total}</div>
            </div>

            <div className="rounded-lg border border-border bg-surface p-3 space-y-1">
              <div className="flex items-center justify-between text-xs text-fg-muted">
                <span>Used (30d)</span>
                <Clock className="h-3.5 w-3.5 text-brand" />
              </div>
              <div className="text-lg font-semibold font-mono text-fg">{metrics.recentlyUsed}</div>
            </div>

            <div className="rounded-lg border border-border bg-surface p-3 space-y-1">
              <div className="flex items-center justify-between text-xs text-fg-muted">
                <span>Revoked</span>
                <ShieldAlert className="h-3.5 w-3.5 text-fg-muted" />
              </div>
              <div className="text-lg font-semibold font-mono text-fg-muted">{metrics.revoked}</div>
            </div>
          </div>
        )}

        {/* Loading State */}
        {keysQuery.isLoading ? (
          <div className="rounded-lg border border-border bg-surface p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-border/80 pb-3">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-4 w-20" />
            </div>
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex items-center justify-between py-2 border-b border-border/40 last:border-0">
                <div className="space-y-1">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-20" />
                </div>
                <Skeleton className="h-4 w-48" />
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-16" />
                <Skeleton className="h-7 w-28" />
              </div>
            ))}
          </div>
        ) : keysQuery.isError ? (
          /* Error State */
          <div className="rounded-lg border border-danger/40 bg-surface p-8 text-center space-y-3">
            <ShieldAlert className="h-8 w-8 text-danger mx-auto" />
            <div className="space-y-1">
              <div className="text-sm font-semibold text-fg">Unable to load API keys</div>
              <p className="text-xs text-fg-muted max-w-sm mx-auto">
                {keysQuery.error instanceof ApiError
                  ? keysQuery.error.userMessage
                  : 'An error occurred while fetching credentials for this project.'}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void keysQuery.refetch()}
              className="text-xs"
            >
              Retry request
            </Button>
          </div>
        ) : keys.length === 0 ? (
          /* Empty State */
          <EmptyState
            icon={<KeyRound className="h-8 w-8 text-brand" />}
            title="No API keys yet"
            description="Create an API key credential to authenticate your SDK workers, microservices, and CI pipelines with Jobinn."
            action={
              <Button
                variant="primary"
                size="sm"
                onClick={() => setCreateOpen(true)}
                className="text-xs font-medium"
              >
                <Plus className="h-3.5 w-3.5 mr-1.5" />
                Create API key
              </Button>
            }
          />
        ) : (
          /* Main Credential Table */
          <ApiKeysTable
            keys={keys}
            selectedKeyId={selectedKey?.id}
            onSelectKey={(k) => setSelectedKey(k)}
            onRotateKey={(k) => setRotateTarget(k)}
            onRevokeKey={(k) => setRevokeTarget(k)}
            isRotatePending={rotateMutation.isPending}
            isRevokePending={revokeMutation.isPending}
          />
        )}
      </div>

      {/* Create API Key Dialog */}
      <CreateApiKeyDialog
        open={createOpen}
        onClose={() => {
          setCreateOpen(false);
          setFormError(null);
        }}
        onSubmit={async (data) => {
          await createMutation.mutateAsync(data);
        }}
        isPending={createMutation.isPending}
        formError={formError}
      />

      {/* Rotate API Key Dialog */}
      <RotateApiKeyDialog
        open={Boolean(rotateTarget)}
        apiKey={rotateTarget}
        onClose={() => setRotateTarget(null)}
        onConfirm={async (keyId) => {
          await rotateMutation.mutateAsync(keyId);
        }}
        isPending={rotateMutation.isPending}
      />

      {/* Revoke API Key Dialog */}
      <RevokeApiKeyDialog
        open={Boolean(revokeTarget)}
        apiKey={revokeTarget}
        onClose={() => setRevokeTarget(null)}
        onConfirm={async (keyId) => {
          await revokeMutation.mutateAsync(keyId);
        }}
        isPending={revokeMutation.isPending}
      />

      {/* Show-Once Secret Reveal Modal */}
      <ApiKeyRevealModal
        open={Boolean(revealedSecret)}
        plaintextKey={revealedSecret}
        keyName={revealedKeyName}
        onClose={() => {
          setRevealedSecret(null);
          setRevealedKeyName(undefined);
        }}
      />

      {/* API Key Inspection Drawer */}
      <ApiKeyDetailDrawer
        open={Boolean(selectedKey)}
        apiKey={selectedKey}
        onClose={() => setSelectedKey(null)}
        onRotate={(k) => {
          setSelectedKey(null);
          setRotateTarget(k);
        }}
        onRevoke={(k) => {
          setSelectedKey(null);
          setRevokeTarget(k);
        }}
      />
    </PageFrame>
  );
}
