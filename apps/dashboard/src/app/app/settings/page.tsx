'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTheme } from 'next-themes';
import { PageFrame } from '@jobinn/ui';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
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
import {
  SETTINGS_RELATED_LINKS,
  SETTINGS_THEME_OPTIONS,
  settingsCopy,
} from '@/config/settings';
import { useTenant } from '@/components/providers/tenant-provider';
import { ApiError, authApi } from '@/lib/api';
import { formatRelativeTime } from '@/lib/format';
import { ChevronRight, Loader2 } from 'lucide-react';

type SessionRow = {
  id: string;
  createdAt?: string;
  expiresAt?: string;
  lastSeenAt?: string;
  userAgent?: string;
  ipInet?: string;
};

export default function SettingsPage() {
  const queryClient = useQueryClient();
  const { user } = useTenant();
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [themeReady, setThemeReady] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passwordMessage, setPasswordMessage] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  useEffect(() => {
    setThemeReady(true);
  }, []);

  const sessionsQuery = useQuery({
    queryKey: ['auth-sessions'],
    queryFn: async () => {
      const res = await authApi.listSessions();
      return (Array.isArray(res) ? res : []) as SessionRow[];
    },
  });

  const changePasswordMutation = useMutation({
    mutationFn: async () => authApi.changePassword({ currentPassword, newPassword }),
    onSuccess: () => {
      setPasswordMessage('Password updated.');
      setPasswordError(null);
      setCurrentPassword('');
      setNewPassword('');
    },
    onError: (err: unknown) => {
      setPasswordMessage(null);
      setPasswordError(err instanceof ApiError ? err.userMessage : 'Failed to change password');
    },
  });

  const revokeMutation = useMutation({
    mutationFn: async (sessionId: string) => authApi.revokeSession(sessionId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['auth-sessions'] });
    },
  });

  const revokeAllMutation = useMutation({
    mutationFn: async () => authApi.revokeAllSessions(),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['auth-sessions'] });
    },
  });

  const themeValue = themeReady ? theme || resolvedTheme || 'system' : 'system';

  return (
    <PageFrame
      title={pageCopy.settings.title}
      description={pageCopy.settings.description}
      breadcrumbs={[
        { label: 'Home', href: '/app' },
        { label: 'Settings' },
      ]}
    >
      <div className="space-y-6">
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>{settingsCopy.profile.title}</CardTitle>
              <CardDescription>{settingsCopy.profile.description}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <p className="mb-1 text-xs font-medium text-fg-muted">Name</p>
                <p className="text-sm text-fg">{user?.displayName || '—'}</p>
              </div>
              <div>
                <p className="mb-1 text-xs font-medium text-fg-muted">Email</p>
                <p className="font-mono text-sm text-fg">{user?.email || '—'}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{settingsCopy.appearance.title}</CardTitle>
              <CardDescription>{settingsCopy.appearance.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <label className="mb-1 block text-xs font-medium text-fg">
                {settingsCopy.appearance.themeLabel}
              </label>
              <Select
                aria-label={settingsCopy.appearance.themeLabel}
                value={themeValue}
                onValueChange={(value) => setTheme(value)}
                options={SETTINGS_THEME_OPTIONS.map((option) => ({
                  value: option.value,
                  label: option.label,
                }))}
              />
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>{settingsCopy.security.title}</CardTitle>
            <CardDescription>{settingsCopy.security.description}</CardDescription>
          </CardHeader>
          <CardContent>
            <form
              className="grid max-w-xl gap-3 sm:grid-cols-2"
              onSubmit={(event) => {
                event.preventDefault();
                changePasswordMutation.mutate();
              }}
            >
              <div className="sm:col-span-1">
                <label className="mb-1 block text-xs font-medium text-fg">
                  {settingsCopy.security.currentPassword}
                </label>
                <Input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />
              </div>
              <div className="sm:col-span-1">
                <label className="mb-1 block text-xs font-medium text-fg">
                  {settingsCopy.security.newPassword}
                </label>
                <Input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  autoComplete="new-password"
                  minLength={8}
                  required
                />
              </div>
              {passwordError ? (
                <p className="sm:col-span-2 text-xs text-danger">{passwordError}</p>
              ) : null}
              {passwordMessage ? (
                <p className="sm:col-span-2 text-xs text-success">{passwordMessage}</p>
              ) : null}
              <div className="sm:col-span-2">
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={
                    changePasswordMutation.isPending ||
                    !currentPassword ||
                    newPassword.length < 8
                  }
                >
                  {changePasswordMutation.isPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    settingsCopy.security.submit
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{settingsCopy.related.title}</CardTitle>
            <CardDescription>{settingsCopy.related.description}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-2">
              {SETTINGS_RELATED_LINKS.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="flex items-start gap-3 rounded-[var(--jobinn-radius-sm)] border border-border bg-surface p-3 transition-colors hover:border-border-strong hover:bg-surface-elevated"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--jobinn-radius-sm)] border border-border bg-surface-elevated text-fg">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-fg">{item.title}</p>
                      <p className="mt-0.5 text-xs text-fg-secondary">{item.description}</p>
                    </div>
                    <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-fg-muted" />
                  </Link>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
            <div>
              <CardTitle>{settingsCopy.sessions.title}</CardTitle>
              <CardDescription>{settingsCopy.sessions.description}</CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              disabled={revokeAllMutation.isPending}
              onClick={() => {
                if (confirm(settingsCopy.sessions.revokeAllConfirm)) {
                  revokeAllMutation.mutate();
                }
              }}
            >
              {revokeAllMutation.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                settingsCopy.sessions.revokeAll
              )}
            </Button>
          </CardHeader>
          <CardContent className="p-0 pt-0">
            {sessionsQuery.isLoading ? (
              <div className="flex h-32 items-center justify-center">
                <Loader2 className="h-5 w-5 animate-spin text-fg-muted" />
              </div>
            ) : sessionsQuery.isError ? (
              <div className="p-5 text-sm text-danger">
                {sessionsQuery.error instanceof ApiError
                  ? sessionsQuery.error.userMessage
                  : 'Failed to load sessions'}
              </div>
            ) : (sessionsQuery.data ?? []).length === 0 ? (
              <EmptyState
                className="m-4 py-10"
                title={settingsCopy.sessions.emptyTitle}
                description={settingsCopy.sessions.emptyDescription}
              />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Session</TableHead>
                    <TableHead>Last seen</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(sessionsQuery.data ?? []).map((session) => (
                    <TableRow key={session.id}>
                      <TableCell>
                        <div className="max-w-[240px] truncate font-mono text-xs">{session.id}</div>
                        <div className="text-xs text-fg-muted">
                          {session.userAgent || session.ipInet || '—'}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-fg-muted">
                        {session.lastSeenAt ? formatRelativeTime(session.lastSeenAt) : '—'}
                      </TableCell>
                      <TableCell className="text-xs text-fg-muted">
                        {session.createdAt ? formatRelativeTime(session.createdAt) : '—'}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-danger"
                          disabled={revokeMutation.isPending}
                          onClick={() => revokeMutation.mutate(session.id)}
                        >
                          {settingsCopy.sessions.revoke}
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
    </PageFrame>
  );
}
