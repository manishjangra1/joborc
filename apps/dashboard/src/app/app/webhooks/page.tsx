'use client';

import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PageHeader } from '@/components/ui/page-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { EmptyState } from '@/components/ui/empty-state';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { pageCopy } from '@/config/copy';
import { ApiError, notificationsApi } from '@/lib/api';
import { useTenant } from '@/components/providers/tenant-provider';
import { formatRelativeTime } from '@/lib/format';
import { Dialog } from '@jobinn/ui';
import { Check, Copy, Loader2, Plus, RefreshCw, Webhook } from 'lucide-react';

type Prefs = {
  emailSpendLimit?: boolean;
  emailUsageThreshold?: boolean;
  emailInvoiceFinalized?: boolean;
  emailJobFailed?: boolean;
};

type Endpoint = {
  id: string;
  url: string;
  description?: string | null;
  status?: string;
  eventFilters?: string[];
  secretLast4?: string;
  createdAt?: string;
};

type Delivery = {
  id: string;
  eventType?: string;
  status?: string;
  attempt?: number;
  httpStatus?: number | null;
  lastError?: string | null;
  createdAt?: string;
  deliveredAt?: string | null;
};

const PREF_FIELDS: Array<{ key: keyof Prefs; label: string }> = [
  { key: 'emailSpendLimit', label: 'Spend limit alerts' },
  { key: 'emailUsageThreshold', label: 'Usage threshold alerts' },
  { key: 'emailInvoiceFinalized', label: 'Invoice finalized' },
  { key: 'emailJobFailed', label: 'Job failed' },
];

export default function WebhooksPage() {
  const { activeOrg, isLoading: tenantLoading } = useTenant();
  const queryClient = useQueryClient();
  const orgId = activeOrg?.id;

  const [selectedEndpointId, setSelectedEndpointId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [secretShown, setSecretShown] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [form, setForm] = useState({
    url: '',
    description: '',
    eventFilters: '',
  });

  const prefsQuery = useQuery({
    queryKey: ['notification-preferences', orgId],
    enabled: Boolean(orgId),
    queryFn: async () => (await notificationsApi.getPreferences(orgId!)) as Prefs,
  });

  const endpointsQuery = useQuery({
    queryKey: ['webhook-endpoints', orgId],
    enabled: Boolean(orgId),
    queryFn: async () => (await notificationsApi.listEndpoints(orgId!)) as Endpoint[],
  });

  const endpoints = endpointsQuery.data ?? [];
  const effectiveEndpointId = useMemo(() => {
    if (selectedEndpointId && endpoints.some((e) => e.id === selectedEndpointId)) {
      return selectedEndpointId;
    }
    return endpoints[0]?.id ?? null;
  }, [selectedEndpointId, endpoints]);

  const deliveriesQuery = useQuery({
    queryKey: ['webhook-deliveries', orgId, effectiveEndpointId],
    enabled: Boolean(orgId && effectiveEndpointId),
    queryFn: async () =>
      (await notificationsApi.listDeliveries(orgId!, effectiveEndpointId!)) as Delivery[],
  });

  const updatePrefsMutation = useMutation({
    mutationFn: async (next: Prefs) => {
      if (!orgId) throw new ApiError('Organization is required', 400);
      return notificationsApi.updatePreferences(orgId, next);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['notification-preferences', orgId] });
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!orgId) throw new ApiError('Organization is required', 400);
      const filters = form.eventFilters
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      return notificationsApi.createEndpoint(orgId, {
        url: form.url.trim(),
        description: form.description.trim() || undefined,
        eventFilters: filters.length > 0 ? filters : undefined,
      });
    },
    onSuccess: (res) => {
      const secret =
        (res as { secret?: string; plaintextSecret?: string })?.secret ||
        (res as { plaintextSecret?: string })?.plaintextSecret ||
        null;
      if (secret) setSecretShown(secret);
      setCreateOpen(false);
      setFormError(null);
      setForm({ url: '', description: '', eventFilters: '' });
      void queryClient.invalidateQueries({ queryKey: ['webhook-endpoints', orgId] });
    },
    onError: (err: unknown) => {
      setFormError(err instanceof ApiError ? err.userMessage : 'Failed to create endpoint');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (endpointId: string) => {
      if (!orgId) throw new ApiError('Organization is required', 400);
      return notificationsApi.deleteEndpoint(orgId, endpointId);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['webhook-endpoints', orgId] });
    },
  });

  const rotateMutation = useMutation({
    mutationFn: async (endpointId: string) => {
      if (!orgId) throw new ApiError('Organization is required', 400);
      return notificationsApi.rotateSecret(orgId, endpointId);
    },
    onSuccess: (res) => {
      const secret =
        (res as { newSecret?: string; secret?: string; plaintextSecret?: string }).newSecret ||
        (res as { secret?: string }).secret ||
        (res as { plaintextSecret?: string }).plaintextSecret ||
        null;
      if (secret) setSecretShown(secret);
      void queryClient.invalidateQueries({ queryKey: ['webhook-endpoints', orgId] });
    },
  });

  const replayMutation = useMutation({
    mutationFn: async (deliveryId: string) => {
      if (!orgId || !effectiveEndpointId) {
        throw new ApiError('Endpoint is required', 400);
      }
      return notificationsApi.replayDelivery(orgId, effectiveEndpointId, deliveryId);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['webhook-deliveries', orgId, effectiveEndpointId],
      });
    },
  });

  if (tenantLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-fg-muted" />
      </div>
    );
  }

  if (!orgId) {
    return (
      <EmptyState
        icon={<Webhook className="h-8 w-8" />}
        title="Select an organization"
        description="Webhooks and notification preferences are organization-scoped."
      />
    );
  }

  const prefs = prefsQuery.data ?? {};

  return (
    <>
      <PageHeader
        title={pageCopy.webhooks.title}
        description={pageCopy.webhooks.description}
        breadcrumbs={[
          { label: 'Home', href: '/app' },
          { label: 'Webhooks' },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                void prefsQuery.refetch();
                void endpointsQuery.refetch();
                void deliveriesQuery.refetch();
              }}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </Button>
            <Button variant="accent" size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="h-3.5 w-3.5" />
              Add endpoint
            </Button>
          </div>
        }
      />

      {secretShown ? (
        <Card className="mb-4 border-brand">
          <CardContent className="space-y-2 pt-5">
            <p className="text-sm font-medium text-fg">
              Copy this webhook secret now — it will not be shown again.
            </p>
            <div className="flex items-center gap-2">
              <pre className="flex-1 overflow-x-auto rounded-[var(--jobinn-radius-sm)] border border-border bg-surface-elevated p-3 font-mono text-xs">
                {secretShown}
              </pre>
              <Button
                variant="secondary"
                size="sm"
                onClick={async () => {
                  await navigator.clipboard.writeText(secretShown);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </Button>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setSecretShown(null)}>
              Dismiss
            </Button>
          </CardContent>
        </Card>
      ) : null}

      <div className="mb-6 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Notification preferences</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {prefsQuery.isLoading ? (
              <Loader2 className="h-5 w-5 animate-spin text-fg-muted" />
            ) : prefsQuery.isError ? (
              <p className="text-sm text-danger">
                {prefsQuery.error instanceof ApiError
                  ? prefsQuery.error.userMessage
                  : 'Failed to load preferences'}
              </p>
            ) : (
              PREF_FIELDS.map(({ key, label }) => (
                <label key={key} className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-fg">{label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(prefs[key])}
                    disabled={updatePrefsMutation.isPending}
                    onChange={(e) =>
                      updatePrefsMutation.mutate({ ...prefs, [key]: e.target.checked })
                    }
                  />
                </label>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Endpoints</CardTitle>
          </CardHeader>
          <CardContent className="p-0 pt-0">
            {endpointsQuery.isLoading ? (
              <div className="flex h-32 items-center justify-center">
                <Loader2 className="h-5 w-5 animate-spin text-fg-muted" />
              </div>
            ) : endpointsQuery.isError ? (
              <div className="p-5 text-sm text-danger">
                {endpointsQuery.error instanceof ApiError
                  ? endpointsQuery.error.userMessage
                  : 'Failed to load endpoints'}
              </div>
            ) : endpoints.length === 0 ? (
              <div className="p-5 text-sm text-fg-muted">No webhook endpoints yet.</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>URL</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {endpoints.map((endpoint) => (
                    <TableRow
                      key={endpoint.id}
                      className={
                        endpoint.id === effectiveEndpointId ? 'bg-surface-elevated' : undefined
                      }
                      onClick={() => setSelectedEndpointId(endpoint.id)}
                    >
                      <TableCell>
                        <div className="max-w-[220px] truncate text-sm font-medium">{endpoint.url}</div>
                        <div className="text-xs text-fg-muted">
                          …{endpoint.secretLast4 || '????'}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={endpoint.status === 'enabled' ? 'success' : 'muted'}>
                          {endpoint.status || '—'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              rotateMutation.mutate(endpoint.id);
                            }}
                            disabled={rotateMutation.isPending}
                          >
                            Rotate
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-danger"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (confirm('Delete this webhook endpoint?')) {
                                deleteMutation.mutate(endpoint.id);
                              }
                            }}
                            disabled={deleteMutation.isPending}
                          >
                            Delete
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Deliveries</CardTitle>
          <p className="text-xs text-fg-muted">
            {effectiveEndpointId
              ? `Endpoint ${effectiveEndpointId}`
              : 'Select an endpoint to inspect deliveries'}
          </p>
        </CardHeader>
        <CardContent className="p-0 pt-0">
          {!effectiveEndpointId ? (
            <div className="p-5 text-sm text-fg-muted">No endpoint selected.</div>
          ) : deliveriesQuery.isLoading ? (
            <div className="flex h-32 items-center justify-center">
              <Loader2 className="h-5 w-5 animate-spin text-fg-muted" />
            </div>
          ) : deliveriesQuery.isError ? (
            <div className="p-5 text-sm text-danger">
              {deliveriesQuery.error instanceof ApiError
                ? deliveriesQuery.error.userMessage
                : 'Failed to load deliveries'}
            </div>
          ) : (deliveriesQuery.data ?? []).length === 0 ? (
            <div className="p-5 text-sm text-fg-muted">No deliveries yet.</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Event</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Attempt</TableHead>
                  <TableHead>When</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(deliveriesQuery.data ?? []).map((d) => (
                  <TableRow key={d.id}>
                    <TableCell className="font-mono text-xs">{d.eventType || '—'}</TableCell>
                    <TableCell>
                      <Badge variant="default">{d.status || '—'}</Badge>
                    </TableCell>
                    <TableCell className="text-xs">
                      {d.attempt ?? '—'}
                      {d.httpStatus != null ? ` · HTTP ${d.httpStatus}` : ''}
                    </TableCell>
                    <TableCell className="text-xs text-fg-muted">
                      {d.createdAt ? formatRelativeTime(d.createdAt) : '—'}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={replayMutation.isPending}
                        onClick={() => replayMutation.mutate(d.id)}
                      >
                        Replay
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={createOpen}
        onClose={() => {
          if (!createMutation.isPending) {
            setCreateOpen(false);
            setFormError(null);
          }
        }}
        title="Add webhook endpoint"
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
              disabled={createMutation.isPending || !form.url.trim()}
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
            <label className="mb-1 block text-xs font-medium text-fg">URL</label>
            <Input
              value={form.url}
              onChange={(e) => setForm((f) => ({ ...f, url: e.target.value }))}
              placeholder="https://example.com/webhooks/jobinn"
              className="rounded-[var(--jobinn-radius-sm)]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-fg">Description</label>
            <Input
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Optional"
              className="rounded-[var(--jobinn-radius-sm)]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-fg">
              Event filters (comma-separated)
            </label>
            <Input
              value={form.eventFilters}
              onChange={(e) => setForm((f) => ({ ...f, eventFilters: e.target.value }))}
              placeholder="job.failed, invoice.finalized"
              className="rounded-[var(--jobinn-radius-sm)]"
            />
          </div>
          {formError ? <p className="text-xs text-danger">{formError}</p> : null}
        </div>
      </Dialog>
    </>
  );
}
