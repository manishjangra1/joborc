'use client';

import * as React from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { FEATURE_FLAGS } from '@/config/feature-flags';
import { useTenant } from '@/components/providers/tenant-provider';
import { queryKeys } from '@/lib/query-keys';

/**
 * SSE client for project-scoped realtime invalidation via BFF proxy.
 * Backend route may 404 until realtime is enabled server-side.
 */
export function RealtimeProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const { activeOrg, activeProject } = useTenant();
  const orgId = activeOrg?.id;
  const projectId = activeProject?.id;

  React.useEffect(() => {
    if (!FEATURE_FLAGS.sseRealtime || !orgId || !projectId) return;

    const url = `/api/proxy/realtime/events?organizationId=${encodeURIComponent(orgId)}&projectId=${encodeURIComponent(projectId)}`;
    const source = new EventSource(url);

    const invalidateOperational = () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.jobs.all(orgId, projectId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.queues.all(orgId, projectId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.workers.all(orgId, projectId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.deadLetter.all(orgId, projectId) });
    };

    source.onmessage = (event) => {
      const data = event.data?.trim();
      if (!data || data === 'heartbeat' || data.startsWith(':')) return;
      try {
        JSON.parse(data);
      } catch {
        // non-JSON payloads still trigger a refresh
      }
      invalidateOperational();
    };

    source.onerror = () => {
      // EventSource retries automatically; no user-facing noise
    };

    return () => {
      source.close();
    };
  }, [orgId, projectId, queryClient]);

  return <>{children}</>;
}
