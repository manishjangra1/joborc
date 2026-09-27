'use client';

import * as React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from '@/components/ui/table';
import { settingsCopy } from '@/config/settings';
import { authApi, ApiError } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';
import { useTenant } from '@/components/providers/tenant-provider';
import { formatRelativeTime } from '@/lib/format';
import {
  Laptop,
  Loader2,
  ShieldCheck,
  AlertCircle,
  Globe,
  Monitor,
  Smartphone,
  CheckCircle2,
} from 'lucide-react';
import type { SessionRow } from './types';

function getDeviceIcon(userAgent?: string) {
  if (!userAgent) return Laptop;
  const ua = userAgent.toLowerCase();
  if (ua.includes('mobile') || ua.includes('iphone') || ua.includes('android')) return Smartphone;
  if (ua.includes('mac') || ua.includes('darwin')) return Laptop;
  if (ua.includes('windows') || ua.includes('win')) return Monitor;
  if (ua.includes('linux')) return Monitor;
  return Globe;
}

export function SessionsPanel() {
  const queryClient = useQueryClient();
  const { user } = useTenant();
  const userId = user?.id ?? 'anonymous';
  const [feedback, setFeedback] = React.useState<string | null>(null);

  const sessionsQuery = useQuery({
    queryKey: queryKeys.auth.sessions(userId),
    queryFn: async () => {
      const res = await authApi.listSessions();
      return (Array.isArray(res) ? res : []) as SessionRow[];
    },
    enabled: Boolean(user?.id),
  });

  const revokeMutation = useMutation({
    mutationFn: async (sessionId: string) => authApi.revokeSession(sessionId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.auth.sessions(userId) });
      setFeedback('Session successfully revoked.');
      setTimeout(() => setFeedback(null), 4000);
    },
    onError: (err: unknown) => {
      setFeedback(err instanceof ApiError ? err.userMessage : 'Failed to revoke session');
    },
  });

  const revokeAllMutation = useMutation({
    mutationFn: async () => authApi.revokeAllSessions(),
    onSuccess: (data) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.auth.sessions(userId) });
      setFeedback(`All other active sessions revoked (${data?.revoked ?? 1} sessions terminated).`);
      setTimeout(() => setFeedback(null), 5000);
    },
    onError: (err: unknown) => {
      setFeedback(err instanceof ApiError ? err.userMessage : 'Failed to revoke sessions');
    },
  });

  const sessions = sessionsQuery.data ?? [];

  return (
    <Card className="border-border bg-surface">
      <CardHeader className="flex flex-col gap-2 border-b border-border pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-[var(--joborc-radius-sm)] border border-border bg-surface-elevated text-fg">
            <Laptop className="h-3.5 w-3.5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <CardTitle className="text-sm font-semibold tracking-tight text-fg sm:text-base">
                {settingsCopy.sessions.title}
              </CardTitle>
              <Badge variant="neutral" className="font-mono text-[10px]">
                {sessions.length} {sessions.length === 1 ? 'client' : 'clients'}
              </Badge>
            </div>
            <CardDescription className="text-xs text-fg-muted mt-0.5">
              {settingsCopy.sessions.description}
            </CardDescription>
          </div>
        </div>

        {sessions.length > 1 ? (
          <Button
            variant="outline"
            size="sm"
            disabled={revokeAllMutation.isPending}
            onClick={() => {
              if (confirm(settingsCopy.sessions.revokeAllConfirm)) {
                revokeAllMutation.mutate();
              }
            }}
            className="h-8 text-xs font-mono text-danger hover:bg-danger/10 border-danger/30"
          >
            {revokeAllMutation.isPending ? (
              <>
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                {settingsCopy.sessions.revokingAll}
              </>
            ) : (
              settingsCopy.sessions.revokeAll
            )}
          </Button>
        ) : null}
      </CardHeader>

      <CardContent className="p-0">
        {feedback ? (
          <div className="flex items-center gap-2 m-4 rounded-[var(--joborc-radius-sm)] border border-success/20 bg-success/10 p-2.5 text-xs text-success">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{feedback}</span>
          </div>
        ) : null}

        {sessionsQuery.isLoading ? (
          <div className="flex h-36 items-center justify-center">
            <Loader2 className="h-5 w-5 animate-spin text-fg-muted" />
          </div>
        ) : sessionsQuery.isError ? (
          <div className="flex items-center gap-2 p-5 text-xs text-danger">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>
              {sessionsQuery.error instanceof ApiError
                ? sessionsQuery.error.userMessage
                : 'Failed to load active sessions'}
            </span>
          </div>
        ) : sessions.length === 0 ? (
          <div className="p-8 text-center space-y-1">
            <p className="text-xs font-medium text-fg">{settingsCopy.sessions.emptyTitle}</p>
            <p className="text-[11px] text-fg-muted">{settingsCopy.sessions.emptyDescription}</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="border-b border-border bg-surface-elevated/40 text-[11px]">
                <TableHead className="font-semibold text-fg">{settingsCopy.sessions.headers.device}</TableHead>
                <TableHead className="font-semibold text-fg">{settingsCopy.sessions.headers.ip}</TableHead>
                <TableHead className="font-semibold text-fg">{settingsCopy.sessions.headers.lastSeen}</TableHead>
                <TableHead className="font-semibold text-fg">{settingsCopy.sessions.headers.created}</TableHead>
                <TableHead className="text-right font-semibold text-fg">{settingsCopy.sessions.headers.action}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sessions.map((session, idx) => {
                const isFirst = idx === 0; // Primary active device
                const DeviceIcon = getDeviceIcon(session.userAgent);

                return (
                  <TableRow key={session.id} className="border-b border-border/60 text-xs hover:bg-surface-elevated/20">
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-border bg-surface-elevated text-fg">
                          <DeviceIcon className="h-3.5 w-3.5 text-fg-muted" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-medium text-fg truncate max-w-[200px]">
                              {session.userAgent ? session.userAgent.split(' ')[0] : 'Web Client'}
                            </span>
                            {isFirst ? (
                              <Badge variant="default" className="bg-brand/10 text-brand border-brand/20 font-mono text-[9px]">
                                <ShieldCheck className="mr-1 h-2.5 w-2.5" />
                                {settingsCopy.sessions.currentSessionBadge}
                              </Badge>
                            ) : null}
                          </div>
                          <span className="font-mono text-[10px] text-fg-muted block truncate max-w-[220px]">
                            id: {session.id.slice(0, 14)}…
                          </span>
                        </div>
                      </div>
                    </TableCell>

                    <TableCell className="font-mono text-[11px] text-fg-secondary">
                      {session.ipInet || '—'}
                    </TableCell>

                    <TableCell className="text-fg-secondary text-xs">
                      {isFirst ? (
                        <span className="font-medium text-emerald-500 flex items-center gap-1">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                          {settingsCopy.sessions.activeNow}
                        </span>
                      ) : session.lastSeenAt ? (
                        formatRelativeTime(session.lastSeenAt)
                      ) : (
                        'Just now'
                      )}
                    </TableCell>

                    <TableCell className="text-fg-muted text-xs">
                      {session.createdAt ? formatRelativeTime(session.createdAt) : 'Recently'}
                    </TableCell>

                    <TableCell className="text-right">
                      {isFirst ? (
                        <span className="text-[11px] text-fg-muted font-mono">—</span>
                      ) : (
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={revokeMutation.isPending}
                          onClick={() => revokeMutation.mutate(session.id)}
                          className="h-7 px-2 text-xs text-danger hover:bg-danger/10 hover:text-danger font-mono"
                        >
                          {settingsCopy.sessions.revoke}
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
