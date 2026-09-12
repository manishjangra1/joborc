'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { KeyRound, Plus, Loader2, Copy, Check, RefreshCw } from 'lucide-react';
import { PageFrame, Dialog } from '@jobinn/ui';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { EmptyState } from '@/components/ui/empty-state';
import { formatRelativeTime } from '@/lib/format';
import { ApiError, apiKeysApi } from '@/lib/api';
import { useTenant } from '@/components/providers/tenant-provider';
import { apiKeysCopy } from '@/config/observe-manage';

type ApiKeyRow = {
  id: string;
  name: string;
  keyPrefix?: string;
  prefix?: string;
  createdAt?: string;
  lastUsedAt?: string | null;
  scopes?: string[] | null;
  revokedAt?: string | null;
  projectId?: string;
};

function plaintextFrom(res: unknown): string | null {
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

  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [plaintextKey, setPlaintextKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const keysQuery = useQuery({
    queryKey: ['api-keys', orgId, projectId],
    enabled: Boolean(tenant),
    queryFn: async () => (await apiKeysApi.list(tenant!)) as ApiKeyRow[],
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!tenant) throw new ApiError('Organization and project are required', 400);
      return apiKeysApi.create({
        ...tenant,
        data: {
          name: name.trim() || `API Key (${new Date().toISOString().slice(0, 10)})`,
          scopes: [
            'jobs:enqueue',
            'jobs:read',
            'jobs:cancel',
            'jobs:retry',
            'queues:read',
            'workers:run',
            'schedules:read',
            'schedules:write',
          ],
        },
      });
    },
    onSuccess: (res) => {
      const key = plaintextFrom(res);
      if (key) setPlaintextKey(key);
      setCreateOpen(false);
      setName('');
      setFormError(null);
      void queryClient.invalidateQueries({ queryKey: ['api-keys', orgId, projectId] });
    },
    onError: (err: unknown) => {
      setFormError(err instanceof ApiError ? err.userMessage : 'Failed to create API key');
    },
  });

  const revokeMutation = useMutation({
    mutationFn: async (keyId: string) => {
      if (!tenant) throw new ApiError('Organization and project are required', 400);
      return apiKeysApi.revoke(keyId, tenant);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['api-keys', orgId, projectId] });
    },
  });

  const rotateMutation = useMutation({
    mutationFn: async (keyId: string) => {
      if (!tenant) throw new ApiError('Organization and project are required', 400);
      return apiKeysApi.rotate(keyId, tenant, { revokeExisting: true });
    },
    onSuccess: (res) => {
      const key = plaintextFrom(res);
      if (key) setPlaintextKey(key);
      void queryClient.invalidateQueries({ queryKey: ['api-keys', orgId, projectId] });
    },
  });

  if (!orgId || !projectId) {
    return (
      <EmptyState
        icon={<KeyRound className="h-8 w-8" />}
        title={!orgId ? apiKeysCopy.gate.orgTitle : apiKeysCopy.gate.projectTitle}
        description={apiKeysCopy.gate.description}
      />
    );
  }

  const keys = keysQuery.data ?? [];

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
          >
            <RefreshCw className={`h-3.5 w-3.5 ${keysQuery.isFetching ? 'animate-spin' : ''}`} />
            {apiKeysCopy.actions.refresh}
          </Button>
          <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            {apiKeysCopy.actions.create}
          </Button>
        </div>
      }
    >
      <div className="space-y-6">
        {plaintextKey ? (
          <Card>
            <CardHeader>
              <CardTitle>{apiKeysCopy.reveal.title}</CardTitle>
              <CardDescription>
                Store this secret securely. The full value is only returned once.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-2">
                <pre className="flex-1 overflow-x-auto rounded-[var(--jobinn-radius-sm)] border border-border bg-surface-elevated p-3 font-mono text-xs text-fg">
                  {plaintextKey}
                </pre>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={async () => {
                    await navigator.clipboard.writeText(plaintextKey);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  }}
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-success" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copied ? apiKeysCopy.reveal.copied : apiKeysCopy.reveal.copy}
                </Button>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setPlaintextKey(null)}>
                {apiKeysCopy.reveal.dismiss}
              </Button>
            </CardContent>
          </Card>
        ) : null}

        {keysQuery.isLoading ? (
          <div className="flex h-64 items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-fg-muted" />
          </div>
        ) : keysQuery.isError ? (
          <Card>
            <CardContent className="space-y-3 py-10 text-center">
              <p className="text-sm font-medium text-danger">
                {keysQuery.error instanceof ApiError
                  ? keysQuery.error.userMessage
                  : 'Failed to load API keys'}
              </p>
              <Button variant="outline" size="sm" onClick={() => void keysQuery.refetch()}>
                Try again
              </Button>
            </CardContent>
          </Card>
        ) : keys.length === 0 ? (
          <EmptyState
            icon={<KeyRound className="h-8 w-8" />}
            title={apiKeysCopy.empty.title}
            description={apiKeysCopy.empty.description}
            action={
              <Button variant="primary" onClick={() => setCreateOpen(true)}>
                <Plus className="h-4 w-4" />
                {apiKeysCopy.actions.create}
              </Button>
            }
          />
        ) : (
          <Card>
            <CardContent className="p-0 pt-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{apiKeysCopy.table.name}</TableHead>
                    <TableHead>{apiKeysCopy.table.prefix}</TableHead>
                    <TableHead>{apiKeysCopy.table.scopes}</TableHead>
                    <TableHead>{apiKeysCopy.table.created}</TableHead>
                    <TableHead>{apiKeysCopy.table.lastUsed}</TableHead>
                    <TableHead className="text-right">{apiKeysCopy.table.actions}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {keys.map((k) => {
                    const revoked = Boolean(k.revokedAt);
                    return (
                      <TableRow key={k.id} className={revoked ? 'opacity-50' : undefined}>
                        <TableCell className="font-medium text-fg">
                          {k.name}{' '}
                          {revoked ? <Badge variant="muted">revoked</Badge> : null}
                        </TableCell>
                        <TableCell className="font-mono text-xs">
                          {k.keyPrefix || k.prefix || '—'}
                        </TableCell>
                        <TableCell className="text-xs text-fg-secondary">
                          {Array.isArray(k.scopes) ? k.scopes.join(', ') : '—'}
                        </TableCell>
                        <TableCell className="text-xs text-fg-muted">
                          {k.createdAt ? formatRelativeTime(k.createdAt) : '—'}
                        </TableCell>
                        <TableCell className="text-xs text-fg-muted">
                          {k.lastUsedAt
                            ? formatRelativeTime(k.lastUsedAt)
                            : apiKeysCopy.table.never}
                        </TableCell>
                        <TableCell className="text-right">
                          {!revoked ? (
                            <div className="flex justify-end gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                disabled={rotateMutation.isPending}
                                onClick={() => {
                                  if (confirm(apiKeysCopy.table.rotateConfirm)) {
                                    rotateMutation.mutate(k.id);
                                  }
                                }}
                              >
                                {apiKeysCopy.table.rotate}
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-danger"
                                disabled={revokeMutation.isPending}
                                onClick={() => {
                                  if (confirm(apiKeysCopy.table.revokeConfirm)) {
                                    revokeMutation.mutate(k.id);
                                  }
                                }}
                              >
                                {apiKeysCopy.table.revoke}
                              </Button>
                            </div>
                          ) : null}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}
      </div>

      <Dialog
        open={createOpen}
        onClose={() => {
          if (!createMutation.isPending) {
            setCreateOpen(false);
            setFormError(null);
          }
        }}
        title={apiKeysCopy.dialog.title}
        footer={
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCreateOpen(false)}
              disabled={createMutation.isPending}
            >
              {apiKeysCopy.dialog.cancel}
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={createMutation.isPending}
              onClick={() => createMutation.mutate()}
            >
              {createMutation.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                apiKeysCopy.dialog.submit
              )}
            </Button>
          </div>
        }
      >
        <div className="space-y-3 p-1">
          <div>
            <label className="mb-1 block text-xs font-medium text-fg">
              {apiKeysCopy.dialog.nameLabel}
            </label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={apiKeysCopy.dialog.namePlaceholder}
            />
          </div>
          {formError ? <p className="text-xs text-danger">{formError}</p> : null}
        </div>
      </Dialog>
    </PageFrame>
  );
}
