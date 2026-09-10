'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Dialog, PageFrame } from '@jobinn/ui';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { teamCopy } from '@/config/team';
import { useTenant } from '@/components/providers/tenant-provider';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { EmptyState } from '@/components/ui/empty-state';
import { ApiError, orgsApi } from '@/lib/api';
import { formatRelativeTime } from '@/lib/format';
import { CreateProjectModal } from '@/components/modals/create-project-modal';
import { ManageProjectsModal } from '@/components/modals/manage-projects-modal';
import { Building2, FolderGit2, Loader2, Pencil, Plus, Settings, Users } from 'lucide-react';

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
  const { user, activeOrg, projects, activeProjectId, setActiveProjectId, isLoading: tenantLoading, refresh } =
    useTenant();
  const queryClient = useQueryClient();
  const orgId = activeOrg?.id;

  const [createProjectOpen, setCreateProjectOpen] = useState(false);
  const [manageProjectsOpen, setManageProjectsOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'owner' | 'member'>('member');
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [editOrgOpen, setEditOrgOpen] = useState(false);
  const [orgForm, setOrgForm] = useState({ name: '', slug: '' });
  const [orgFormError, setOrgFormError] = useState<string | null>(null);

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

  const updateOrgMutation = useMutation({
    mutationFn: async () => {
      if (!orgId) throw new ApiError('Organization is required', 400);
      return orgsApi.update(orgId, {
        name: orgForm.name.trim(),
        slug: orgForm.slug.trim() || undefined,
      });
    },
    onSuccess: async () => {
      setEditOrgOpen(false);
      setOrgFormError(null);
      await refresh();
    },
    onError: (err: unknown) => {
      setOrgFormError(err instanceof ApiError ? err.userMessage : 'Failed to update organization');
    },
  });

  const deleteOrgMutation = useMutation({
    mutationFn: async () => {
      if (!orgId) throw new ApiError('Organization is required', 400);
      return orgsApi.delete(orgId);
    },
    onSuccess: async () => {
      await refresh();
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
        title={teamCopy.emptyOrg.title}
        description={teamCopy.emptyOrg.description}
      />
    );
  }

  const members = membersQuery.data ?? [];
  const invitations = invitationsQuery.data ?? [];
  const isOwner =
    (activeOrg?.role || '').toLowerCase() === 'owner' ||
    members.some(
      (m) =>
        (m.role || '').toLowerCase() === 'owner' &&
        (memberUserId(m) === user?.id ||
          (m.email || m.user?.email || '').toLowerCase() === (user?.email || '').toLowerCase()),
    );

  return (
    <PageFrame
      title={teamCopy.page.title}
      description={teamCopy.page.description}
      breadcrumbs={[
        { label: 'Home', href: '/app' },
        { label: teamCopy.page.title },
      ]}
      actions={
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setCreateProjectOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            {teamCopy.actions.newProject}
          </Button>
          <Button variant="primary" size="sm" onClick={() => setInviteOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            {teamCopy.actions.inviteMember}
          </Button>
        </div>
      }
    >
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>{teamCopy.organization.title}</CardTitle>
            <CardDescription>{teamCopy.organization.description}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-[var(--jobinn-radius-sm)] border border-border bg-surface-elevated text-fg">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <p className="text-lg font-semibold text-fg">{activeOrg?.name}</p>
                <p className="text-xs text-fg-secondary">
                  {teamCopy.organization.slugLabel}:{' '}
                  <span className="font-mono text-fg">{activeOrg?.slug}</span>
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
              <Badge variant="muted" className="font-mono text-xs">
                {activeOrg?.id}
              </Badge>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setOrgForm({
                    name: activeOrg?.name || '',
                    slug: activeOrg?.slug || '',
                  });
                  setOrgFormError(null);
                  setEditOrgOpen(true);
                }}
              >
                <Pencil className="h-3.5 w-3.5" />
                {teamCopy.organization.edit}
              </Button>
              {isOwner ? (
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-danger"
                  disabled={deleteOrgMutation.isPending}
                  onClick={() => {
                    if (confirm(teamCopy.organization.deleteConfirm)) {
                      deleteOrgMutation.mutate();
                    }
                  }}
                >
                  {deleteOrgMutation.isPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    teamCopy.organization.delete
                  )}
                </Button>
              ) : null}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
            <div>
              <CardTitle className="flex items-center gap-2">
                <FolderGit2 className="h-4 w-4 text-fg-muted" />
                {teamCopy.projects.title} ({projects.length})
              </CardTitle>
              <CardDescription>{teamCopy.projects.description}</CardDescription>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => setManageProjectsOpen(true)}>
                <Settings className="h-3.5 w-3.5" />
                {teamCopy.actions.manage}
              </Button>
              <Button variant="primary" size="sm" onClick={() => setCreateProjectOpen(true)}>
                <Plus className="h-3.5 w-3.5" />
                {teamCopy.actions.create}
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-0 pt-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{teamCopy.projects.columns.name}</TableHead>
                  <TableHead>{teamCopy.projects.columns.slug}</TableHead>
                  <TableHead>{teamCopy.projects.columns.id}</TableHead>
                  <TableHead className="text-right">{teamCopy.projects.columns.action}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {projects.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="py-6 text-center text-xs text-fg-muted">
                      {teamCopy.projects.empty}
                    </TableCell>
                  </TableRow>
                ) : (
                  projects.map((p) => {
                    const selected = activeProjectId === p.id;
                    return (
                      <TableRow key={p.id}>
                        <TableCell className="font-medium text-fg">{p.name}</TableCell>
                        <TableCell className="font-mono text-xs text-fg-secondary">{p.slug}</TableCell>
                        <TableCell className="max-w-[160px] truncate font-mono text-xs text-fg-muted">
                          {p.id}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant={selected ? 'secondary' : 'outline'}
                            size="sm"
                            onClick={() => setActiveProjectId(selected ? null : p.id)}
                          >
                            {selected
                              ? teamCopy.actions.clearProject
                              : teamCopy.actions.selectProject}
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

        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>{teamCopy.members.title}</CardTitle>
              <CardDescription>{teamCopy.members.description}</CardDescription>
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
                <div className="p-5 text-sm text-fg-muted">{teamCopy.members.empty}</div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{teamCopy.members.columns.member}</TableHead>
                      <TableHead>{teamCopy.members.columns.role}</TableHead>
                      <TableHead className="text-right">
                        {teamCopy.members.columns.actions}
                      </TableHead>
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
                            <div className="text-sm font-medium text-fg">{name}</div>
                            <div className="text-xs text-fg-muted">{email}</div>
                          </TableCell>
                          <TableCell>
                            <Badge variant={role === 'owner' ? 'neutral' : 'default'}>
                              {role}
                            </Badge>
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
                                  {teamCopy.members.makeOwner}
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
                                  {teamCopy.members.makeMember}
                                </Button>
                              )}
                              {role !== 'owner' ? (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  disabled={transferMutation.isPending || !userId}
                                  onClick={() => {
                                    if (confirm(teamCopy.members.transferConfirm)) {
                                      transferMutation.mutate(userId);
                                    }
                                  }}
                                >
                                  {teamCopy.members.transfer}
                                </Button>
                              ) : null}
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-danger"
                                disabled={removeMutation.isPending || !userId}
                                onClick={() => {
                                  if (confirm(teamCopy.members.removeConfirm)) {
                                    removeMutation.mutate(userId);
                                  }
                                }}
                              >
                                {teamCopy.members.remove}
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
              <CardTitle>{teamCopy.invitations.title}</CardTitle>
              <CardDescription>{teamCopy.invitations.description}</CardDescription>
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
                <div className="p-5 text-sm text-fg-muted">{teamCopy.invitations.empty}</div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{teamCopy.invitations.columns.email}</TableHead>
                      <TableHead>{teamCopy.invitations.columns.role}</TableHead>
                      <TableHead>{teamCopy.invitations.columns.expires}</TableHead>
                      <TableHead className="text-right">
                        {teamCopy.invitations.columns.actions}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {invitations.map((inv) => (
                      <TableRow key={inv.id}>
                        <TableCell className="text-sm text-fg">{inv.email}</TableCell>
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
                            {teamCopy.invitations.revoke}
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
        title={teamCopy.inviteDialog.title}
        footer={
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setInviteOpen(false)}
              disabled={inviteMutation.isPending}
            >
              {teamCopy.inviteDialog.cancel}
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={inviteMutation.isPending || !inviteEmail.trim()}
              onClick={() => inviteMutation.mutate()}
            >
              {inviteMutation.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                teamCopy.inviteDialog.submit
              )}
            </Button>
          </div>
        }
      >
        <div className="space-y-3 p-1">
          <div>
            <label className="mb-1 block text-xs font-medium text-fg">
              {teamCopy.inviteDialog.emailLabel}
            </label>
            <Input
              type="email"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder={teamCopy.inviteDialog.emailPlaceholder}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-fg">
              {teamCopy.inviteDialog.roleLabel}
            </label>
            <Select
              aria-label={teamCopy.inviteDialog.roleLabel}
              value={inviteRole}
              onValueChange={(v) => setInviteRole(v as 'owner' | 'member')}
              options={teamCopy.inviteDialog.roles.map((role) => ({
                value: role.value,
                label: role.label,
              }))}
            />
          </div>
          {inviteError ? <p className="text-xs text-danger">{inviteError}</p> : null}
        </div>
      </Dialog>

      <Dialog
        open={editOrgOpen}
        onClose={() => {
          if (!updateOrgMutation.isPending) {
            setEditOrgOpen(false);
            setOrgFormError(null);
          }
        }}
        title={teamCopy.orgDialog.title}
        footer={
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setEditOrgOpen(false)}
              disabled={updateOrgMutation.isPending}
            >
              {teamCopy.orgDialog.cancel}
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={updateOrgMutation.isPending || !orgForm.name.trim()}
              onClick={() => updateOrgMutation.mutate()}
            >
              {updateOrgMutation.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                teamCopy.orgDialog.save
              )}
            </Button>
          </div>
        }
      >
        <div className="space-y-3 p-1">
          <div>
            <label className="mb-1 block text-xs font-medium text-fg">
              {teamCopy.orgDialog.nameLabel}
            </label>
            <Input
              value={orgForm.name}
              onChange={(e) => setOrgForm((f) => ({ ...f, name: e.target.value }))}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-fg">
              {teamCopy.orgDialog.slugLabel}
            </label>
            <Input
              value={orgForm.slug}
              onChange={(e) => setOrgForm((f) => ({ ...f, slug: e.target.value }))}
              className="font-mono"
            />
          </div>
          {orgFormError ? <p className="text-xs text-danger">{orgFormError}</p> : null}
        </div>
      </Dialog>
    </PageFrame>
  );
}
