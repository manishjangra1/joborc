'use client';

import { useState } from 'react';
import { KeyRound, Plus } from 'lucide-react';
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

interface ApiKeysPanelProps {
  keys: ApiKey[];
}

export function ApiKeysPanel({ keys: initial }: ApiKeysPanelProps) {
  const [keys, setKeys] = useState(initial);
  const [created, setCreated] = useState<string | null>(null);

  function createKey() {
    const prefix = `jk_live_${Math.random().toString(36).slice(2, 6)}`;
    const secret = `${prefix}_${Math.random().toString(36).slice(2, 18)}`;
    setKeys((prev) => [
      {
        id: `key_${Date.now()}`,
        name: 'New key',
        prefix,
        createdAt: new Date().toISOString(),
        scopes: ['jobs:write', 'jobs:read'],
        revoked: false,
      },
      ...prev,
    ]);
    setCreated(secret);
  }

  function revoke(id: string) {
    setKeys((prev) =>
      prev.map((k) => (k.id === id ? { ...k, revoked: true } : k)),
    );
  }

  if (keys.length === 0) {
    return (
      <EmptyState
        icon={<KeyRound className="h-8 w-8" />}
        title="No API keys"
        description="Create a key to enqueue jobs from the SDK."
        action={
          <Button variant="accent" onClick={createKey}>
            <Plus className="h-4 w-4" /> Create API key
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button variant="accent" onClick={createKey}>
          <Plus className="h-4 w-4" /> Create API key
        </Button>
      </div>
      {created ? (
        <Card className="border-brand">
          <CardContent className="space-y-2 pt-5">
            <p className="text-sm font-medium text-fg">
              Copy this secret now — it won&apos;t be shown again.
            </p>
            <pre className="overflow-x-auto rounded-lg bg-sidebar p-3 font-mono text-xs text-sidebar-fg">
              {created}
            </pre>
            <Button variant="secondary" size="sm" onClick={() => setCreated(null)}>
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
                <TableHead>Last used</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {keys.map((k) => (
                <TableRow key={k.id} className={k.revoked ? 'opacity-50' : undefined}>
                  <TableCell className="font-medium">
                    {k.name}{' '}
                    {k.revoked ? <Badge variant="muted">revoked</Badge> : null}
                  </TableCell>
                  <TableCell className="font-mono text-xs">{k.prefix}…</TableCell>
                  <TableCell className="text-fg-secondary">
                    {k.scopes.join(', ')}
                  </TableCell>
                  <TableCell className="text-fg-muted">
                    {k.lastUsedAt ? formatRelativeTime(k.lastUsedAt) : '—'}
                  </TableCell>
                  <TableCell className="text-right">
                    {!k.revoked ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-danger"
                        onClick={() => revoke(k.id)}
                      >
                        Revoke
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
