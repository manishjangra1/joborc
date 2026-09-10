'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PageHeader } from '@/components/ui/page-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { pageCopy } from '@/config/copy';
import { useTenant } from '@/components/providers/tenant-provider';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { EmptyState } from '@/components/ui/empty-state';
import { ApiError, orgsApi } from '@/lib/api';
import { formatRelativeTime } from '@/lib/format';
import { CreateProjectModal } from '@/components/modals/create-project-modal';
import { ManageProjectsModal } from '@/components/modals/manage-projects-modal';
import { Dialog } from '@jobinn/ui';
import {
  Building2,
  FolderGit2,
  Loader2,
  Plus,
  Settings,
  Users,
} from 'lucide-react';

type Member = {
  id?: string;
  userId?: string;
  role?: 'owner' | 'member' | string;
  user?: { email?: string; name?: string };
  email?: string;
  name?: string;
};

type Invitation = {
  id: string;
  email: string;
  role?: string;
  expiresAt?: string;
  createdAt?: string;
};

function memberUserId(m: Member) {
  return m.userId || m.id || '';
}

export default function OrganizationsPage() {
  const {
    activeOrg,
    projects,
    activeProjectId,
    setActiveProjectId,
    isLoading: tenantLoading,
  } = useTenant();
  const queryClient = useQueryClient();
  const orgId = activeOrg?.id;

  const [createProjectOpen, setCreateProjectOpen] = useState(false);
  const [manageProjectsOpen, setManageProjectsOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'owner' | 'member'>('member');
  const [inviteError, setInviteError] = useState<string | null>(null);

  const membersQuery = useQuery({
    queryKey: ['org-members', orgId],
    enabled: Boolean(orgId),
    queryFn: async () => (await orgsApi.listMembers(orgId!)) as Member[],
  });

  const invitationsQuery = useQuery({
    queryKey: ['org-invitations', orgId],
    enabled: Boolean(orgId),
    queryFn: async () => (await orgsApi.listInvitations(orgId!)) as Invitation[],
  });

  const inviteMutation = useMutation({
    mutationFn: async () => {
      if (!orgId) throw new ApiError('Organization is required', 400);
      return orgsApi.invite(orgId, { email: inviteEmail.trim(), role: inviteRole });
    },
    onSuccess: () => {
      setInviteOpen(false);
      setInviteEmail('');
      setInviteRole('member');
      setInviteError(null);
      void queryClient.invalidateQueries({ queryKey: ['org-invitations', orgId] });
    },
    onError: (err: unknown) => {
      setInviteError(err instanceof ApiError ? err.userMessage : 'Failed to send invitation');
    },
  });

  const changeRoleMutation = useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: 'owner' | 'member' }) => {
      if (!orgId) throw new ApiError('Organization is required', 400);
      return orgsApi.changeMemberRole(orgId, userId, role);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['org-members', orgId] });
    },
  });

  const removeMutation = useMutation({
    mutationFn: async (userId: string) => {
      if (!orgId) throw new ApiError('Organization is required', 400);
      return orgsApi.removeMember(orgId, userId);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['org-members', orgId] });
    },
  });

  const transferMutation = useMutation({
    mutationFn: async (userId: string) => {
      if (!orgId) throw new ApiError('Organization is required', 400);
      return orgsApi.transferOwnership(orgId, userId);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['org-members', orgId] });
    },
  });

  const revokeInviteMutation = useMutation({
    mutationFn: async (invitationId: string) => {
      if (!orgId) throw new ApiError('Organization is required', 400);
      return orgsApi.revokeInvitation(orgId, invitationId);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['org-invitations', orgId] });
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
        icon={<Users className="h-8 w-8" />}
        title="Select an organization"
        description="Team management requires an active organization."
      />
    );
  }

  const members = membersQuery.data ?? [];
  const invitations = invitationsQuery.data ?? [];

  return (
    <>
      <PageHeader
        title={pageCopy.organizations.title}
        description={pageCopy.organizations.description}
        breadcrumbs={[
          { label: 'Home', href: '/app' },
          { label: 'Team' },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCreateProjectOpen(true)}
            >
              <Plus className="h-3.5 w-3.5" />
              New project
            </Button>
            <Button variant="accent" size="sm" onClick={() => setInviteOpen(true)}>
              <Plus className="h-3.5 w-3.5" />
              Invite member
            </Button>
          </div>
        }
      />

      <Card className="mb-6">
        <CardContent className="flex flex-col gap-3 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-[var(--jobinn-radius-sm)] border border-border bg-surface-elevated text-fg">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-fg-muted">
                Active organization
              </p>
              <p className="text-lg font-semibold text-fg">{activeOrg?.name}</p>
              <p className="text-xs text-fg-secondary">
                Slug: <span className="font-mono text-fg">{activeOrg?.slug}</span>
              </p>
            </div>
          </div>
          <Badge variant="default" className="font-mono text-xs self-start sm:self-center">
            {activeOrg?.id}
          </Badge>
        </CardContent>
      </Card>

      <div className="mb-6">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-semibold text-fg">
              <FolderGit2 className="h-4 w-4" />
              Projects ({projects.length})
            </h3>
            <p className="text-xs text-fg-muted">
              Projects isolate queues, jobs, and API keys within this organization.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setManageProjectsOpen(true)}>
              <Settings className="h-3.5 w-3.5" />
              Manage
            </Button>
            <Button variant="accent" size="sm" onClick={() => setCreateProjectOpen(true)}>
              <Plus className="h-3.5 w-3.5" />
              Create
            </Button>
          </div>
        </div>

        <Card>
          <CardContent className="p-0 pt-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Slug</TableHead>
                  <TableHead>Project ID</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {projects.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="py-6 text-center text-xs text-fg-muted">
                      No projects yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  projects.map((p) => {
                    const selected = activeProjectId === p.id;
                    return (
                      <TableRow key={p.id}>
                        <TableCell className="font-medium">{p.name}</TableCell>
                        <TableCell className="font-mono text-xs text-fg-secondary">{p.slug}</TableCell>
                        <TableCell className="max-w-[160px] truncate font-mono text-xs text-fg-muted">
                          {p.id}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant={selected ? 'accent' : 'outline'}
                            size="sm"
                            onClick={() => setActiveProjectId(selected ? null : p.id)}
                          >
                            {selected ? 'Clear filter' : 'Select'}
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      <div className="mb-6 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Members</CardTitle>
          </CardHeader>
          <CardContent className="p-0 pt-0">
            {membersQuery.isLoading ? (
              <div className="flex h-32 items-center justify-center">
                <Loader2 className="h-5 w-5 animate-spin text-fg-muted" />
              </div>
            ) : membersQuery.isError ? (
              <div className="p-5 text-sm text-danger">
                {membersQuery.error instanceof ApiError
                  ? membersQuery.error.userMessage
                  : 'Failed to load members'}
              </div>
            ) : members.length === 0 ? (
              <div className="p-5 text-sm text-fg-muted">No members returned.</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Member</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {members.map((m) => {
                    const userId = memberUserId(m);
                    const email = m.user?.email || m.email || '—';
                    const name = m.user?.name || m.name || email;
                    const role = (m.role || 'member') as 'owner' | 'member';
                    return (
                      <TableRow key={userId || email}>
                        <TableCell>
                          <div className="text-sm font-medium">{name}</div>
                          <div className="text-xs text-fg-muted">{email}</div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={role === 'owner' ? 'brand' : 'default'}>{role}</Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex flex-wrap justify-end gap-1">
                            {role !== 'owner' ? (
                              <Button
                                variant="ghost"
                                size="sm"
                                disabled={changeRoleMutation.isPending || !userId}
                                onClick={() =>
                                  changeRoleMutation.mutate({ userId, role: 'owner' })
                                }
                              >
                                Make owner
                              </Button>
                            ) : (
                              <Button
                                variant="ghost"
                                size="sm"
                                disabled={changeRoleMutation.isPending || !userId}
                                onClick={() =>
                                  changeRoleMutation.mutate({ userId, role: 'member' })
                                }
                              >
                                Make member
                              </Button>
                            )}
                            {role !== 'owner' ? (
                              <Button
                                variant="ghost"
                                size="sm"
                                disabled={transferMutation.isPending || !userId}
                                onClick={() => {
                                  if (confirm('Transfer ownership to this member?')) {
                                    transferMutation.mutate(userId);
                                  }
                                }}
                              >
                                Transfer
                              </Button>
                            ) : null}
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-danger"
                              disabled={removeMutation.isPending || !userId}
                              onClick={() => {
                                if (confirm('Remove this member from the organization?')) {
                                  removeMutation.mutate(userId);
                                }
                              }}
                            >
                              Remove
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Invitations</CardTitle>
          </CardHeader>
          <CardContent className="p-0 pt-0">
            {invitationsQuery.isLoading ? (
              <div className="flex h-32 items-center justify-center">
                <Loader2 className="h-5 w-5 animate-spin text-fg-muted" />
              </div>
            ) : invitationsQuery.isError ? (
              <div className="p-5 text-sm text-danger">
                {invitationsQuery.error instanceof ApiError
                  ? invitationsQuery.error.userMessage
                  : 'Failed to load invitations'}
              </div>
            ) : invitations.length === 0 ? (
              <div className="p-5 text-sm text-fg-muted">No pending invitations.</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Email</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Expires</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invitations.map((inv) => (
                    <TableRow key={inv.id}>
                      <TableCell className="text-sm">{inv.email}</TableCell>
                      <TableCell>
                        <Badge variant="default">{inv.role || 'member'}</Badge>
                      </TableCell>
                      <TableCell className="text-xs text-fg-muted">
                        {inv.expiresAt ? formatRelativeTime(inv.expiresAt) : '—'}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-danger"
                          disabled={revokeInviteMutation.isPending}
                          onClick={() => revokeInviteMutation.mutate(inv.id)}
                        >
                          Revoke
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

      <CreateProjectModal
        isOpen={createProjectOpen}
        onClose={() => setCreateProjectOpen(false)}
      />
      <ManageProjectsModal
        isOpen={manageProjectsOpen}
        onClose={() => setManageProjectsOpen(false)}
      />

      <Dialog
        open={inviteOpen}
        onClose={() => {
          if (!inviteMutation.isPending) {
            setInviteOpen(false);
            setInviteError(null);
          }
        }}
        title="Invite member"
        footer={
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setInviteOpen(false)}
              disabled={inviteMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              variant="accent"
              size="sm"
              disabled={inviteMutation.isPending || !inviteEmail.trim()}
              onClick={() => inviteMutation.mutate()}
            >
              {inviteMutation.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                'Send invite'
              )}
            </Button>
          </div>
        }
      >
        <div className="space-y-3 p-1">
          <div>
            <label className="mb-1 block text-xs font-medium text-fg">Email</label>
            <Input
              type="email"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="teammate@company.com"
              className="rounded-[var(--jobinn-radius-sm)]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-fg">Role</label>
            <Select
              aria-label="Invitation role"
              value={inviteRole}
              onValueChange={(v) => setInviteRole(v as 'owner' | 'member')}
              options={[
                { value: 'member', label: 'Member' },
                { value: 'owner', label: 'Owner' },
              ]}
            />
          </div>
          {inviteError ? <p className="text-xs text-danger">{inviteError}</p> : null}
        </div>
      </Dialog>
    </>
  );
}
