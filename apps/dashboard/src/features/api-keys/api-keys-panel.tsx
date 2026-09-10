'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { KeyRound, Plus, Loader2, Copy, Check, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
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
import { Dialog } from '@jobinn/ui';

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
          scopes: ['jobs:enqueue', 'jobs:read', 'queues:read'],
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
        title={!orgId ? 'Select an organization' : 'Select a project'}
        description="API keys are project-scoped. Choose an organization and project first."
      />
    );
  }

  const keys = keysQuery.data ?? [];

  return (
    <div className="space-y-4">
      <div className="flex justify-end gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => void keysQuery.refetch()}
          disabled={keysQuery.isFetching}
        >
          <RefreshCw className={`h-3.5 w-3.5 ${keysQuery.isFetching ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
        <Button variant="accent" size="sm" onClick={() => setCreateOpen(true)}>
          <Plus className="h-3.5 w-3.5" />
          Create API key
        </Button>
      </div>

      {plaintextKey ? (
        <Card className="border-brand">
          <CardContent className="space-y-2 pt-5">
            <p className="text-sm font-medium text-fg">
              Copy this API key now — it will not be displayed again.
            </p>
            <div className="flex items-center gap-2">
              <pre className="flex-1 overflow-x-auto rounded-[var(--jobinn-radius-sm)] border border-border bg-surface-elevated p-3 font-mono text-xs">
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
                {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </Button>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setPlaintextKey(null)}>
              Dismiss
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
          title="No API keys"
          description="Create an API key to authenticate SDK clients for this project."
          action={
            <Button variant="accent" onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              Create API key
            </Button>
          }
        />
      ) : (
        <Card>
          <CardContent className="p-0 pt-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Prefix</TableHead>
                  <TableHead>Scopes</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Last used</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {keys.map((k) => {
                  const revoked = Boolean(k.revokedAt);
                  return (
                    <TableRow key={k.id} className={revoked ? 'opacity-50' : undefined}>
                      <TableCell className="font-medium">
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
                        {k.lastUsedAt ? formatRelativeTime(k.lastUsedAt) : 'Never'}
                      </TableCell>
                      <TableCell className="text-right">
                        {!revoked ? (
                          <div className="flex justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={rotateMutation.isPending}
                              onClick={() => {
                                if (confirm('Rotate this key? The previous secret will be revoked.')) {
                                  rotateMutation.mutate(k.id);
                                }
                              }}
                            >
                              Rotate
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-danger"
                              disabled={revokeMutation.isPending}
                              onClick={() => {
                                if (confirm('Revoke this API key? This cannot be undone.')) {
                                  revokeMutation.mutate(k.id);
                                }
                              }}
                            >
                              Revoke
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

      <Dialog
        open={createOpen}
        onClose={() => {
          if (!createMutation.isPending) {
            setCreateOpen(false);
            setFormError(null);
          }
        }}
        title="Create API key"
        footer={
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCreateOpen(false)}
              disabled={createMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              variant="accent"
              size="sm"
              disabled={createMutation.isPending}
              onClick={() => createMutation.mutate()}
            >
              {createMutation.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                'Create'
              )}
            </Button>
          </div>
        }
      >
        <div className="space-y-3 p-1">
          <div>
            <label className="mb-1 block text-xs font-medium text-fg">Name</label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="SDK production"
              className="rounded-[var(--jobinn-radius-sm)]"
            />
          </div>
          {formError ? <p className="text-xs text-danger">{formError}</p> : null}
        </div>
      </Dialog>
    </div>
  );
}
