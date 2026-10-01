'use client';

import * as React from 'react';
import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { Dialog } from '@joborc/ui';
import { Button } from '@/components/ui/button';
import { MetricStrip, type MetricItem } from '@/components/ui/metric-strip';
import { NoOrganizationState } from '@/components/ui/no-organization-state';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { controlSurfaceClass } from '@/components/ui/control-styles';
import { formatNumber, formatRelativeTime } from '@/lib/format';
import { webhooksCopy } from '@/config/observe-manage';
import { operateCopy } from '@/config/operate';
import { ApiError, notificationsApi } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';
import { PageHeader } from '@/components/ui/page-header';
import { FilterBar } from '@/components/ui/filter-bar';
import { ErrorState } from '@/components/ui/error-state';
import { useTenant } from '@/components/providers/tenant-provider';
import { cn } from '@/lib/utils';
import {
  EndpointsTable,
  EndpointDetailPanel,
  CreateEndpointPanel,
  EditEndpointPanel,
  DeliveryDetailDialog,
  RotateSecretDialog,
  SecretRevealBanner,
  NotificationPrefsDialog,
  type WebhookEndpoint,
  type WebhookDelivery,
  type NotificationPreferences,
} from '@/features/webhooks';
import {
  Webhook,
  Plus,
  RefreshCw,
  Mail,
  Search,
  X,
  Loader2,
  AlertCircle,
} from 'lucide-react';

export default function WebhooksPage() {
  const { activeOrg, isLoading: tenantLoading } = useTenant();
  const queryClient = useQueryClient();
  const orgId = activeOrg?.id;

  // Search and Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'enabled' | 'disabled'>('all');

  // In-Layout Panels & Modals State
  const [selectedEndpoint, setSelectedEndpoint] = useState<WebhookEndpoint | null>(null);
  const [editingEndpoint, setEditingEndpoint] = useState<WebhookEndpoint | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [rotatingEndpoint, setRotatingEndpoint] = useState<WebhookEndpoint | null>(null);
  const [deletingEndpoint, setDeletingEndpoint] = useState<WebhookEndpoint | null>(null);
  const [inspectedDelivery, setInspectedDelivery] = useState<WebhookDelivery | null>(null);
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [revealedSecret, setRevealedSecret] = useState<{
    secret: string;
    title: string;
    description: string;
  } | null>(null);

  // 1. Fetch Webhook Endpoints
  const endpointsQuery = useQuery({
    queryKey: queryKeys.webhooks.endpoints(orgId!),
    enabled: Boolean(orgId),
    queryFn: async () => {
      const res = await notificationsApi.listEndpoints(orgId!);
      return (res ?? []) as WebhookEndpoint[];
    },
  });

  const endpoints = useMemo(() => endpointsQuery.data ?? [], [endpointsQuery.data]);

  // 2. Keep selected endpoint in sync if updated in cache
  const effectiveSelectedEndpoint = useMemo(() => {
    if (!selectedEndpoint) return null;
    return endpoints.find((e) => e.id === selectedEndpoint.id) ?? selectedEndpoint;
  }, [selectedEndpoint, endpoints]);

  // 3. Fetch Deliveries for the currently opened endpoint
  const deliveriesQuery = useQuery({
    queryKey: queryKeys.webhooks.deliveries(
      orgId!,
      effectiveSelectedEndpoint?.id ?? '',
    ),
    enabled: Boolean(orgId && effectiveSelectedEndpoint?.id),
    queryFn: async () => {
      const res = await notificationsApi.listDeliveries(orgId!, effectiveSelectedEndpoint!.id);
      return (res ?? []) as WebhookDelivery[];
    },
  });

  const deliveries = useMemo(() => deliveriesQuery.data ?? [], [deliveriesQuery.data]);

  // 4. Fetch Notification Preferences
  const prefsQuery = useQuery({
    queryKey: queryKeys.webhooks.preferences(orgId!),
    enabled: Boolean(orgId),
    queryFn: async () => {
      const res = await notificationsApi.getPreferences(orgId!);
      return (res ?? {}) as NotificationPreferences;
    },
  });

  // Filtered Endpoints
  const filteredEndpoints = useMemo(() => {
    return endpoints.filter((ep) => {
      if (statusFilter === 'enabled' && ep.status !== 'enabled') return false;
      if (statusFilter === 'disabled' && ep.status !== 'disabled') return false;
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase();
      const matchesUrl = ep.url.toLowerCase().includes(q);
      const matchesDesc = (ep.description || '').toLowerCase().includes(q);
      const matchesFilters = (ep.eventFilters || []).some((f) => f.toLowerCase().includes(q));
      return matchesUrl || matchesDesc || matchesFilters;
    });
  }, [endpoints, statusFilter, searchQuery]);

  const enabledCount = useMemo(
    () => endpoints.filter((e) => e.status === 'enabled').length,
    [endpoints]
  );
  const disabledCount = useMemo(
    () => endpoints.filter((e) => e.status === 'disabled').length,
    [endpoints]
  );

  // Standard Metric Strip Items
  const metricItems = useMemo<MetricItem[]>(() => {
    const total = endpoints.length;
    const enabled = enabledCount;

    // Distinct subscribed event topics across all endpoints
    const distinctTopics = new Set<string>();
    for (const ep of endpoints) {
      if (ep.eventFilters) {
        for (const filter of ep.eventFilters) {
          distinctTopics.add(filter);
        }
      }
    }

    const deliveries24h = deliveries.length;
    const failed24h = deliveries.filter(
      (d) => d.status === 'failed_permanently' || (d.httpStatus && d.httpStatus >= 400)
    ).length;

    const successCount = deliveries.filter(
      (d) => d.status === 'delivered' || (d.httpStatus && d.httpStatus >= 200 && d.httpStatus < 300)
    ).length;

    const successRate = deliveries24h > 0 ? (successCount / deliveries24h) * 100 : null;

    return [
      {
        label: 'Total Endpoints',
        value: formatNumber(total),
        tone: total > 0 ? 'brand' : 'default',
        hint: `${enabled} active`,
      },
      {
        label: 'Subscribed Topics',
        value: formatNumber(distinctTopics.size),
        hint: 'Event filters',
      },
      {
        label: 'Deliveries (24h)',
        value: formatNumber(deliveries24h),
        hint: 'Total dispatched',
      },
      {
        label: 'Failed (24h)',
        value: formatNumber(failed24h),
        tone: failed24h > 0 ? 'danger' : 'success',
        hint: failed24h === 0 ? 'Healthy' : 'Needs attention',
      },
      {
        label: 'Success Rate',
        value: successRate != null ? `${successRate.toFixed(1)}%` : '—',
        tone:
          successRate != null && successRate >= 99
            ? 'success'
            : successRate != null && successRate < 90
              ? 'danger'
              : 'default',
        hint: deliveries24h > 0 ? 'Operational' : 'No traffic',
      },
    ];
  }, [endpoints, enabledCount, deliveries]);

  // Mutations
  const createMutation = useMutation({
    mutationFn: async (params: { url: string; description?: string; eventFilters?: string[] }) => {
      if (!orgId) throw new ApiError('Organization is required', 400);
      return notificationsApi.createEndpoint(orgId, params);
    },
    onSuccess: (res) => {
      const data = res as {
        secret?: string;
        plaintextSecret?: string;
        endpoint?: WebhookEndpoint;
      };
      const secret = data.secret || data.plaintextSecret;
      if (secret) {
        setRevealedSecret({
          secret,
          title: 'Webhook endpoint created',
          description:
            'Save your signing secret now. It is used to generate HMAC signatures for event payloads and will not be displayed again.',
        });
      }
      setCreateOpen(false);
      void queryClient.invalidateQueries({ queryKey: queryKeys.webhooks.endpoints(orgId!) });
      if (data.endpoint) {
        setSelectedEndpoint(data.endpoint);
      }
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (params: {
      url?: string;
      description?: string;
      status?: 'enabled' | 'disabled';
      eventFilters?: string[];
    }) => {
      if (!orgId || !editingEndpoint) throw new ApiError('Endpoint is required', 400);
      return notificationsApi.updateEndpoint(orgId, editingEndpoint.id, params);
    },
    onSuccess: (updated) => {
      setEditingEndpoint(null);
      void queryClient.invalidateQueries({ queryKey: queryKeys.webhooks.endpoints(orgId!) });
      if (updated) {
        setSelectedEndpoint(updated as WebhookEndpoint);
      }
    },
  });

  const toggleStatusMutation = useMutation({
    mutationFn: async (endpoint: WebhookEndpoint) => {
      if (!orgId) throw new ApiError('Organization is required', 400);
      const nextStatus = endpoint.status === 'enabled' ? 'disabled' : 'enabled';
      return notificationsApi.updateEndpoint(orgId, endpoint.id, { status: nextStatus });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.webhooks.endpoints(orgId!) });
    },
  });

  const rotateMutation = useMutation({
    mutationFn: async (endpointId: string) => {
      if (!orgId) throw new ApiError('Organization is required', 400);
      return notificationsApi.rotateSecret(orgId, endpointId);
    },
    onSuccess: (res) => {
      const data = res as {
        newSecret?: string;
        secret?: string;
        plaintextSecret?: string;
      };
      const secret = data.newSecret || data.secret || data.plaintextSecret;
      if (secret) {
        setRevealedSecret({
          secret,
          title: 'Signing secret rotated successfully',
          description:
            'Your new webhook signing secret is ready. The previous secret remains active in dual-signing mode for a 24-hour grace period.',
        });
      }
      setRotatingEndpoint(null);
      void queryClient.invalidateQueries({ queryKey: queryKeys.webhooks.endpoints(orgId!) });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (endpointId: string) => {
      if (!orgId) throw new ApiError('Organization is required', 400);
      return notificationsApi.deleteEndpoint(orgId, endpointId);
    },
    onSuccess: () => {
      if (selectedEndpoint && deletingEndpoint && selectedEndpoint.id === deletingEndpoint.id) {
        setSelectedEndpoint(null);
      }
      setDeletingEndpoint(null);
      void queryClient.invalidateQueries({ queryKey: queryKeys.webhooks.endpoints(orgId!) });
    },
  });

  const replayMutation = useMutation({
    mutationFn: async (deliveryId: string) => {
      if (!orgId || !effectiveSelectedEndpoint) throw new ApiError('Endpoint is required', 400);
      return notificationsApi.replayDelivery(orgId, effectiveSelectedEndpoint.id, deliveryId);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.webhooks.deliveries(orgId!, effectiveSelectedEndpoint!.id),
      });
    },
  });

  const updatePrefsMutation = useMutation({
    mutationFn: async (next: NotificationPreferences) => {
      if (!orgId) throw new ApiError('Organization is required', 400);
      return notificationsApi.updatePreferences(orgId, next as Record<string, unknown>);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.webhooks.preferences(orgId!) });
    },
  });

  const handleRefresh = () => {
    void endpointsQuery.refetch();
    if (effectiveSelectedEndpoint?.id) {
      void deliveriesQuery.refetch();
    }
    void prefsQuery.refetch();
  };

  const handleOpenCreate = () => {
    setSelectedEndpoint(null);
    setEditingEndpoint(null);
    setCreateOpen(true);
  };

  const handleSelectEndpoint = (ep: WebhookEndpoint) => {
    setCreateOpen(false);
    setEditingEndpoint(null);
    setSelectedEndpoint((prev) => (prev?.id === ep.id ? null : ep));
  };

  const handleOpenEdit = (ep: WebhookEndpoint) => {
    setCreateOpen(false);
    setSelectedEndpoint(null);
    setEditingEndpoint(ep);
  };

  // Close panel on Escape key
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (createOpen) setCreateOpen(false);
        else if (editingEndpoint) setEditingEndpoint(null);
        else if (selectedEndpoint) setSelectedEndpoint(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [createOpen, editingEndpoint, selectedEndpoint]);

  const hasSidePanel = Boolean(createOpen || editingEndpoint || effectiveSelectedEndpoint);

  if (tenantLoading) {
    return (
      <div className="h-[calc(100vh-var(--joborc-topbar-height)-3rem)] flex flex-col space-y-4 overflow-hidden">
        <div className="flex items-center justify-between pb-3 border-b border-border/80">
          <div className="space-y-1">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-6 w-32" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-8 w-20" />
            <Skeleton className="h-8 w-28" />
          </div>
        </div>
        <Skeleton className="h-16 w-full shrink-0 rounded-lg" />
        <Skeleton className="h-10 w-full shrink-0 rounded-md" />
        <Skeleton className="flex-1 w-full rounded-lg" />
      </div>
    );
  }

  if (!activeOrg) {
    return <NoOrganizationState />;
  }

  return (
    <div className="flex items-stretch gap-5 w-full h-[calc(100vh-var(--joborc-topbar-height)-3rem)] overflow-hidden">
      {/* Left Column: Page Header, Metric Strip, Filter Bar, and Endpoints Table */}
      <div className="min-w-0 flex-1 h-full flex flex-col space-y-3">
        <div className="shrink-0">
          <PageHeader
            title={webhooksCopy.page.title}
            description={webhooksCopy.page.description}
            actions={
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPrefsOpen(true)}
                  className="h-8 gap-1.5 px-2.5 text-xs font-mono"
                >
                  <Mail className="h-3.5 w-3.5 text-fg-muted" />
                  <span>Email Alerts</span>
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleRefresh}
                  disabled={endpointsQuery.isFetching}
                  className="h-8 gap-1.5 px-2.5 text-xs font-mono"
                >
                  <RefreshCw
                    className={cn(
                      'h-3 w-3',
                      endpointsQuery.isFetching ? 'animate-spin text-brand' : 'text-fg-muted'
                    )}
                  />
                  <span>{endpointsQuery.isFetching ? 'Syncing…' : operateCopy.common.refresh}</span>
                </Button>

                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleOpenCreate}
                  className="h-8 gap-1.5 px-3 text-xs font-medium"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{webhooksCopy.actions.addEndpoint}</span>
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
              title={revealedSecret.title}
              description={revealedSecret.description}
              onDismiss={() => setRevealedSecret(null)}
            />
          </div>
        )}

        {/* Summary Metric Strip */}
        <div className="shrink-0">
          {endpointsQuery.isLoading ? (
            <Skeleton className="h-16 w-full rounded-lg" />
          ) : (
            <MetricStrip metrics={metricItems} />
          )}
        </div>

        <div className="shrink-0">
          <FilterBar>
            <div className="relative flex-1 min-w-[180px] max-w-sm">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-fg-muted" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search endpoints by URL, event, description…"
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
                All ({endpoints.length})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('enabled')}
                className={cn(
                  'rounded px-2.5 py-1 text-xs font-medium transition-colors',
                  statusFilter === 'enabled'
                    ? 'bg-surface text-fg font-semibold shadow-xs'
                    : 'text-fg-muted hover:text-fg'
                )}
              >
                Enabled ({enabledCount})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('disabled')}
                className={cn(
                  'rounded px-2.5 py-1 text-xs font-medium transition-colors',
                  statusFilter === 'disabled'
                    ? 'bg-surface text-fg font-semibold shadow-xs'
                    : 'text-fg-muted hover:text-fg'
                )}
              >
                Disabled ({disabledCount})
              </button>
            </div>
          </FilterBar>
        </div>

        {/* Master Pane */}
        <section className="flex-1 min-h-0 rounded-lg border border-border bg-surface overflow-hidden flex flex-col">
          {endpointsQuery.isLoading ? (
            <div className="space-y-2 p-4 flex-1 overflow-hidden">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
            </div>
          ) : endpointsQuery.isError ? (
            <ErrorState
              error={endpointsQuery.error}
              onRetry={() => void endpointsQuery.refetch()}
              compact
              className="m-4"
            />
          ) : filteredEndpoints.length === 0 && endpoints.length === 0 ? (
            <div className="p-8 text-center flex-1 flex items-center justify-center">
              <EmptyState
                embedded
                icon={<Webhook className="h-8 w-8" />}
                title={webhooksCopy.endpoints.emptyTitle}
                description={webhooksCopy.endpoints.emptyDescription}
                action={
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={handleOpenCreate}
                    className="h-8 text-xs font-medium"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{webhooksCopy.actions.addEndpoint}</span>
                  </Button>
                }
              />
            </div>
          ) : filteredEndpoints.length === 0 ? (
            <div className="p-8 text-center flex-1 flex items-center justify-center">
              <EmptyState
                embedded
                icon={<Webhook className="h-8 w-8 text-fg-muted" />}
                title="No webhook endpoints match your filter"
                description="Try adjusting your search terms or status filters."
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
            <EndpointsTable
              endpoints={filteredEndpoints}
              selectedEndpointId={effectiveSelectedEndpoint?.id}
              onSelectEndpoint={handleSelectEndpoint}
              onAddEndpoint={handleOpenCreate}
              onEditEndpoint={handleOpenEdit}
              onRotateSecret={(ep) => setRotatingEndpoint(ep)}
              onToggleStatus={(ep) => toggleStatusMutation.mutate(ep)}
              onDeleteEndpoint={(ep) => setDeletingEndpoint(ep)}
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
                ? 'create-endpoint-panel'
                : editingEndpoint
                  ? `edit-${editingEndpoint.id}`
                  : `view-${effectiveSelectedEndpoint?.id}`
            }
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="shrink-0 h-full w-[440px] xl:w-[480px] 2xl:w-[520px] max-w-[520px] overflow-hidden"
          >
            <div className="w-full h-full">
              {createOpen ? (
                <CreateEndpointPanel
                  onClose={() => setCreateOpen(false)}
                  onSubmit={async (params) => {
                    await createMutation.mutateAsync(params);
                  }}
                  isPending={createMutation.isPending}
                />
              ) : editingEndpoint ? (
                <EditEndpointPanel
                  endpoint={editingEndpoint}
                  onClose={() => setEditingEndpoint(null)}
                  onSubmit={async (params) => {
                    await updateMutation.mutateAsync(params);
                  }}
                  isPending={updateMutation.isPending}
                />
              ) : effectiveSelectedEndpoint ? (
                <EndpointDetailPanel
                  endpoint={effectiveSelectedEndpoint}
                  deliveries={deliveries}
                  isLoadingDeliveries={deliveriesQuery.isLoading}
                  onClose={() => setSelectedEndpoint(null)}
                  onEdit={(ep) => handleOpenEdit(ep)}
                  onRotateSecret={(ep) => setRotatingEndpoint(ep)}
                  onToggleStatus={(ep) => toggleStatusMutation.mutate(ep)}
                  onDelete={(ep) => setDeletingEndpoint(ep)}
                  onInspectDelivery={(d) => setInspectedDelivery(d)}
                  onReplayDelivery={(id) => replayMutation.mutate(id)}
                  isReplaying={replayMutation.isPending}
                />
              ) : null}
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Delivery Inspection Dialog */}
      <DeliveryDetailDialog
        delivery={inspectedDelivery}
        endpoint={effectiveSelectedEndpoint}
        open={Boolean(inspectedDelivery)}
        onClose={() => setInspectedDelivery(null)}
        onReplay={(id) => replayMutation.mutate(id)}
        isReplaying={replayMutation.isPending}
      />

      {/* Rotate Secret Dialog */}
      <RotateSecretDialog
        open={Boolean(rotatingEndpoint)}
        endpoint={rotatingEndpoint}
        onClose={() => setRotatingEndpoint(null)}
        onConfirm={async (id) => {
          await rotateMutation.mutateAsync(id);
        }}
        isPending={rotateMutation.isPending}
      />

      {/* Delete Endpoint Confirmation Dialog */}
      {deletingEndpoint && (
        <Dialog
          open={Boolean(deletingEndpoint)}
          onClose={() => {
            if (!deleteMutation.isPending) setDeletingEndpoint(null);
          }}
          title="Delete Webhook Endpoint"
          footer={
            <div className="flex items-center justify-end gap-2 w-full">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setDeletingEndpoint(null)}
                disabled={deleteMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => deleteMutation.mutate(deletingEndpoint.id)}
                disabled={deleteMutation.isPending}
                className="bg-danger hover:bg-danger/90 text-white"
              >
                {deleteMutation.isPending ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                    Deleting...
                  </>
                ) : (
                  'Delete endpoint'
                )}
              </Button>
            </div>
          }
        >
          <div className="space-y-2 text-xs text-fg-muted">
            <p>
              Are you sure you want to delete the endpoint{' '}
              <strong className="font-mono text-fg">{deletingEndpoint.url}</strong>?
            </p>
            <p className="text-danger">
              This action cannot be undone. Webhook deliveries scheduled for this endpoint will be permanently stopped.
            </p>
          </div>
        </Dialog>
      )}

      {/* Email Notification Alerts Configuration Dialog */}
      <NotificationPrefsDialog
        open={prefsOpen}
        onClose={() => setPrefsOpen(false)}
        preferences={prefsQuery.data ?? {}}
        onUpdate={async (prefs) => {
          await updatePrefsMutation.mutateAsync(prefs);
        }}
        isLoading={prefsQuery.isLoading}
        isSaving={updatePrefsMutation.isPending}
      />
    </div>
  );
}
