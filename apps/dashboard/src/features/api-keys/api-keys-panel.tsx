'use client';

import { useState } from 'react';
import { KeyRound, Plus, Loader2, Copy, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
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
import type { ApiKey } from '@/types/models';
import { apiKeysApi } from '@/lib/api';
import { useTenant } from '@/components/providers/tenant-provider';

interface ApiKeysPanelProps {
  keys: ApiKey[];
  onRefresh?: () => void;
}

export function ApiKeysPanel({ keys, onRefresh }: ApiKeysPanelProps) {
  const { activeOrg, activeProject } = useTenant();
  const [createdSecret, setCreatedSecret] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);

  async function handleCreateKey() {
    if (!activeOrg?.id || !activeProject?.id) {
      alert('Select a specific project before creating an API key.');
      return;
    }
    try {
      setIsCreating(true);
      const res = await apiKeysApi.create({
        orgId: activeOrg.id,
        projectId: activeProject.id,
        data: {
          name: `API Key (${new Date().toLocaleDateString()})`,
          scopes: ['jobs:enqueue', 'jobs:read', 'queues:read'],
        },
      });
      if (res?.plaintextKey) {
        setCreatedSecret(res.plaintextKey);
      }
      onRefresh?.();
    } catch (err: any) {
      alert(`Failed to create API key: ${err?.message || 'Error'}`);
    } finally {
      setIsCreating(false);
    }
  }

  async function handleRevoke(key: ApiKey) {
    const projectId = key.projectId || activeProject?.id;
    if (!activeOrg?.id || !projectId) {
      alert('Cannot determine which project owns this API key.');
      return;
    }
    if (!confirm('Are you sure you want to revoke this API key? This cannot be undone.')) return;
    try {
      setRevokingId(key.id);
      await apiKeysApi.revoke(key.id, {
        orgId: activeOrg.id,
        projectId,
      });
      onRefresh?.();
    } catch (err: any) {
      alert(`Failed to revoke API key: ${err?.message || 'Error'}`);
    } finally {
      setRevokingId(null);
    }
  }

  const handleCopy = () => {
    if (createdSecret) {
      navigator.clipboard.writeText(createdSecret);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (keys.length === 0 && !createdSecret) {
    return (
      <EmptyState
        icon={<KeyRound className="h-8 w-8" />}
        title="No API keys"
        description="Create an API key to securely connect and authenticate SDK clients."
        action={
          <Button variant="accent" onClick={handleCreateKey} disabled={isCreating || !activeProject}>
            {isCreating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            <span>Create API key</span>
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button variant="accent" onClick={handleCreateKey} disabled={isCreating || !activeProject}>
          {isCreating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          <span>Create API key</span>
        </Button>
      </div>

      {createdSecret ? (
        <Card className="border-brand">
          <CardContent className="space-y-2 pt-5">
            <p className="text-sm font-medium text-fg">
              Copy this API key secret now — it will not be displayed again.
            </p>
            <div className="flex items-center gap-2">
              <pre className="flex-1 overflow-x-auto rounded-lg bg-sidebar p-3 font-mono text-xs text-sidebar-fg">
                {createdSecret}
              </pre>
              <Button variant="secondary" size="sm" onClick={handleCopy} className="flex items-center gap-1.5">
                {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </Button>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setCreatedSecret(null)}>
              Dismiss
            </Button>
          </CardContent>
        </Card>
      ) : null}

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
              {keys.map((k) => (
                <TableRow key={k.id} className={k.revoked ? 'opacity-50' : undefined}>
                  <TableCell className="font-medium">
                    {k.name}{' '}
                    {k.revoked ? <Badge variant="muted">revoked</Badge> : null}
                  </TableCell>
                  <TableCell className="font-mono text-xs">{k.prefix || 'jk_live_…'}…</TableCell>
                  <TableCell className="text-fg-secondary text-xs">
                    {Array.isArray(k.scopes) ? k.scopes.join(', ') : 'all'}
                  </TableCell>
                  <TableCell className="text-fg-muted text-xs">
                    {formatRelativeTime(k.createdAt)}
                  </TableCell>
                  <TableCell className="text-fg-muted text-xs">
                    {k.lastUsedAt ? formatRelativeTime(k.lastUsedAt) : 'Never'}
                  </TableCell>
                  <TableCell className="text-right">
                    {!k.revoked ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-danger hover:bg-danger/10"
                        onClick={() => handleRevoke(k)}
                        disabled={revokingId === k.id}
                      >
                        {revokingId === k.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Revoke'}
                      </Button>
                    ) : null}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
