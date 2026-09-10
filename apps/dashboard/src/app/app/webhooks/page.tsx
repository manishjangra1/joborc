'use client';

import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PageFrame, Dialog } from '@jobinn/ui';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { EmptyState } from '@/components/ui/empty-state';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { webhooksCopy } from '@/config/observe-manage';
import { ApiError, notificationsApi } from '@/lib/api';
import { useTenant } from '@/components/providers/tenant-provider';
import { formatRelativeTime } from '@/lib/format';
import { Check, Copy, Loader2, Pencil, Plus, RefreshCw, Webhook } from 'lucide-react';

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

export default function WebhooksPage() {
  const { activeOrg, isLoading: tenantLoading } = useTenant();
  const queryClient = useQueryClient();
  const orgId = activeOrg?.id;

  const [selectedEndpointId, setSelectedEndpointId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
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

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!orgId || !editingId) throw new ApiError('Endpoint is required', 400);
      const filters = form.eventFilters
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      return notificationsApi.updateEndpoint(orgId, editingId, {
        url: form.url.trim(),
        description: form.description.trim() || undefined,
        eventFilters: filters.length > 0 ? filters : undefined,
      });
    },
    onSuccess: () => {
      setEditOpen(false);
      setEditingId(null);
      setFormError(null);
      setForm({ url: '', description: '', eventFilters: '' });
      void queryClient.invalidateQueries({ queryKey: ['webhook-endpoints', orgId] });
    },
    onError: (err: unknown) => {
      setFormError(err instanceof ApiError ? err.userMessage : 'Failed to update endpoint');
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
    <PageFrame
      title={webhooksCopy.page.title}
      description={webhooksCopy.page.description}
      breadcrumbs={[
        { label: 'Home', href: '/app' },
        { label: webhooksCopy.page.title },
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
            {webhooksCopy.actions.refresh}
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setForm({ url: '', description: '', eventFilters: '' });
              setFormError(null);
              setCreateOpen(true);
            }}
          >
            <Plus className="h-3.5 w-3.5" />
            {webhooksCopy.actions.addEndpoint}
          </Button>
        </div>
      }
    >
      <div className="space-y-6">
        {secretShown ? (
          <Card>
            <CardHeader>
              <CardTitle>{webhooksCopy.reveal.title}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-2">
                <pre className="flex-1 overflow-x-auto rounded-[var(--jobinn-radius-sm)] border border-border bg-surface-elevated p-3 font-mono text-xs text-fg">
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
                  {copied ? webhooksCopy.reveal.copied : webhooksCopy.reveal.copy}
                </Button>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setSecretShown(null)}>
                {webhooksCopy.reveal.dismiss}
              </Button>
            </CardContent>
          </Card>
        ) : null}

        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>{webhooksCopy.preferences.title}</CardTitle>
              <CardDescription>{webhooksCopy.preferences.description}</CardDescription>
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
                webhooksCopy.prefs.map(({ key, label }) => (
                  <label
                    key={key}
                    className="flex cursor-pointer items-center justify-between gap-3 text-sm text-fg"
                  >
                    <span>{label}</span>
                    <Checkbox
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
              <CardTitle>{webhooksCopy.endpoints.title}</CardTitle>
              <CardDescription>{webhooksCopy.endpoints.description}</CardDescription>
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
                <div className="p-5 text-sm text-fg-muted">{webhooksCopy.endpoints.empty}</div>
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
                          <div className="max-w-[220px] truncate text-sm font-medium text-fg">
                            {endpoint.url}
                          </div>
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
                                setEditingId(endpoint.id);
                                setForm({
                                  url: endpoint.url,
                                  description: endpoint.description || '',
                                  eventFilters: (endpoint.eventFilters || []).join(', '),
                                });
                                setFormError(null);
                                setEditOpen(true);
                                setSelectedEndpointId(endpoint.id);
                              }}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              {webhooksCopy.actions.edit}
                            </Button>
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
            <CardTitle>{webhooksCopy.deliveries.title}</CardTitle>
            <CardDescription>
              {effectiveEndpointId
                ? `Endpoint ${effectiveEndpointId}`
                : webhooksCopy.deliveries.descriptionSelect}
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0 pt-0">
            {!effectiveEndpointId ? (
              <div className="p-5 text-sm text-fg-muted">{webhooksCopy.deliveries.noneSelected}</div>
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
              <div className="p-5 text-sm text-fg-muted">{webhooksCopy.deliveries.empty}</div>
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
                          {webhooksCopy.deliveries.replay}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog
        open={createOpen}
        onClose={() => {
          if (!createMutation.isPending) {
            setCreateOpen(false);
            setFormError(null);
          }
        }}
        title={webhooksCopy.dialog.title}
        footer={
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCreateOpen(false)}
              disabled={createMutation.isPending}
            >
              {webhooksCopy.dialog.cancel}
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={createMutation.isPending || !form.url.trim()}
              onClick={() => createMutation.mutate()}
            >
              {createMutation.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                webhooksCopy.dialog.submit
              )}
            </Button>
          </div>
        }
      >
        <div className="space-y-3 p-1">
          <div>
            <label className="mb-1 block text-xs font-medium text-fg">
              {webhooksCopy.dialog.urlLabel}
            </label>
            <Input
              value={form.url}
              onChange={(e) => setForm((f) => ({ ...f, url: e.target.value }))}
              placeholder={webhooksCopy.dialog.urlPlaceholder}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-fg">
              {webhooksCopy.dialog.descriptionLabel}
            </label>
            <Input
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder={webhooksCopy.dialog.descriptionPlaceholder}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-fg">
              {webhooksCopy.dialog.filtersLabel}
            </label>
            <Input
              value={form.eventFilters}
              onChange={(e) => setForm((f) => ({ ...f, eventFilters: e.target.value }))}
              placeholder={webhooksCopy.dialog.filtersPlaceholder}
            />
          </div>
          {formError ? <p className="text-xs text-danger">{formError}</p> : null}
        </div>
      </Dialog>

      <Dialog
        open={editOpen}
        onClose={() => {
          if (!updateMutation.isPending) {
            setEditOpen(false);
            setEditingId(null);
            setFormError(null);
          }
        }}
        title={webhooksCopy.dialog.editTitle}
        footer={
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setEditOpen(false)}
              disabled={updateMutation.isPending}
            >
              {webhooksCopy.dialog.cancel}
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={updateMutation.isPending || !form.url.trim()}
              onClick={() => updateMutation.mutate()}
            >
              {updateMutation.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                webhooksCopy.dialog.save
              )}
            </Button>
          </div>
        }
      >
        <div className="space-y-3 p-1">
          <div>
            <label className="mb-1 block text-xs font-medium text-fg">
              {webhooksCopy.dialog.urlLabel}
            </label>
            <Input
              value={form.url}
              onChange={(e) => setForm((f) => ({ ...f, url: e.target.value }))}
              placeholder={webhooksCopy.dialog.urlPlaceholder}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-fg">
              {webhooksCopy.dialog.descriptionLabel}
            </label>
            <Input
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder={webhooksCopy.dialog.descriptionPlaceholder}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-fg">
              {webhooksCopy.dialog.filtersLabel}
            </label>
            <Input
              value={form.eventFilters}
              onChange={(e) => setForm((f) => ({ ...f, eventFilters: e.target.value }))}
              placeholder={webhooksCopy.dialog.filtersPlaceholder}
            />
          </div>
          {formError ? <p className="text-xs text-danger">{formError}</p> : null}
        </div>
      </Dialog>
    </PageFrame>
  );
}
