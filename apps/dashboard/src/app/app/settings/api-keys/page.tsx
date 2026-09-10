'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { PageHeader } from '@/components/ui/page-header';
import { ApiKeysPanel } from '@/features/api-keys/api-keys-panel';
import { NoOrganizationState } from '@/components/ui/no-organization-state';
import { pageCopy } from '@/config/copy';
import { apiKeysApi } from '@/lib/api';
import { useTenant } from '@/components/providers/tenant-provider';
import type { ApiKey } from '@/types/models';
import { Loader2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function ApiKeysPage() {
  const { activeOrg, activeProject, projects, isLoading: tenantLoading } = useTenant();
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchKeys = useCallback(async () => {
    if (!activeOrg?.id) {
      setKeys([]);
      return;
    }

    const targetProjectIds = activeProject ? [activeProject.id] : projects.map((p) => p.id);
    if (targetProjectIds.length === 0) {
      setKeys([]);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      const fetchPromises = targetProjectIds.map((projectId) =>
        apiKeysApi.list({
          orgId: activeOrg.id,
          projectId,
        }).then((keys) => keys.map((k) => ({ ...k, _projectId: projectId }))).catch(() => [])
      );

      const results = await Promise.all(fetchPromises);
      const items = results.flat();

      const mapped: ApiKey[] = items.map((k: any) => ({
        id: k.id || k.keyId,
        name: k.name || 'Default Key',
        prefix: k.keyPrefix || k.prefix || (k.key ? k.key.slice(0, 10) : 'jk_live_'),
        createdAt: k.createdAt || new Date().toISOString(),
        lastUsedAt: k.lastUsedAt ?? undefined,
        scopes: k.scopes || ['jobs:enqueue', 'jobs:read'],
        revoked: Boolean(k.revokedAt || k.revoked || k.status === 'revoked'),
        projectId: k.projectId || k._projectId,
      }));
      setKeys(mapped);
    } catch (err: any) {
      setError(err?.message || 'Failed to load API keys');
    } finally {
      setIsLoading(false);
    }
  }, [activeOrg?.id, activeProject, projects]);

  useEffect(() => {
    fetchKeys();
  }, [fetchKeys]);

  if (tenantLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-fg-muted" />
      </div>
    );
  }

  if (!activeOrg) {
    return <NoOrganizationState />;
  }

  return (
    <>
      <PageHeader
        title={pageCopy.apiKeys.title}
        description={pageCopy.apiKeys.description}
        breadcrumbs={[
          { label: 'Home', href: '/app' },
          { label: 'Settings', href: '/app/settings' },
          { label: 'API keys' },
        ]}
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={fetchKeys}
            disabled={isLoading}
            className="flex items-center gap-2"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </Button>
        }
      />
      {isLoading && keys.length === 0 ? (
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-fg-muted" />
        </div>
      ) : error ? (
        <div className="rounded-xl border border-border bg-surface p-8 text-center">
          <p className="text-sm font-medium text-danger">{error}</p>
          <Button variant="outline" size="sm" onClick={fetchKeys} className="mt-3">
            Try again
          </Button>
        </div>
      ) : (
        <ApiKeysPanel keys={keys} onRefresh={fetchKeys} />
      )}
    </>
  );
}
