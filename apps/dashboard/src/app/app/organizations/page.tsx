'use client';

import * as React from 'react';
import { useState, useMemo } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { NoOrganizationState } from '@/components/ui/no-organization-state';
import { useTenant } from '@/components/providers/tenant-provider';
import { useFeatureFlags } from '@/components/providers/feature-flags-provider';
import { ApiError, orgsApi } from '@/lib/api';
import { teamCopy } from '@/config/team';
import { operateCopy } from '@/config/operate';
import { ROUTES } from '@/config/routes';
import { queryKeys } from '@/lib/query-keys';
import { PageHeader } from '@/components/ui/page-header';
import { CreateProjectModal } from '@/components/modals/create-project-modal';
import { ManageProjectsModal } from '@/components/modals/manage-projects-modal';
import {
  OrgSummaryBar,
  ProjectsTable,
  MembersTable,
  InvitationsTable,
  EditOrgDialog,
  DeleteOrgDialog,
  InviteMemberDialog,
  TransferOwnershipDialog,
  RemoveMemberDialog,
  RevokeInviteDialog,
  type Member,
  type Invitation,
  type Project,
} from '@/features/team';
import { Plus, RefreshCw, Settings2, UserPlus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { assignableInviteRoles } from '@/features/team/assignable-roles';
import { permissionsForRole } from '@/features/navigation/use-actor-permissions';

function getMemberUserId(m: Member): string {
  return m.userId || m.id || '';
}

export default function OrganizationsPage() {
  const {
    user,
    activeOrg,
    projects,
    activeProjectId,
    setActiveProjectId,
    isLoading: tenantLoading,
    refresh,
  } = useTenant();
  const featureFlags = useFeatureFlags();
  const queryClient = useQueryClient();
  const orgId = activeOrg?.id;

  // Modals & Dialogs State
  const [createProjectOpen, setCreateProjectOpen] = useState(false);
  const [manageProjectsOpen, setManageProjectsOpen] = useState(false);
  const [editOrgOpen, setEditOrgOpen] = useState(false);
  const [deleteOrgOpen, setDeleteOrgOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);

  // Selected project for row highlight
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);

  // Member & Invite action dialogs
  const [transferTargetMember, setTransferTargetMember] = useState<Member | null>(null);
  const [removeTargetMember, setRemoveTargetMember] = useState<Member | null>(null);
  const [revokeTargetInvite, setRevokeTargetInvite] = useState<Invitation | null>(null);

  // Errors
  const [editOrgError, setEditOrgError] = useState<string | null>(null);
  const [inviteError, setInviteError] = useState<string | null>(null);

  // 1. Fetch Members Query
  const membersQuery = useQuery({
    queryKey: queryKeys.team.members(orgId!),
    enabled: Boolean(orgId),
    queryFn: async () => (await orgsApi.listMembers(orgId!)) as Member[],
  });

  // 2. Fetch Invitations Query
  const invitationsQuery = useQuery({
    queryKey: queryKeys.team.invitations(orgId!),
    enabled: Boolean(orgId),
    queryFn: async () => (await orgsApi.listInvitations(orgId!)) as Invitation[],
  });

  const members = useMemo(() => membersQuery.data ?? [], [membersQuery.data]);
  const invitations = useMemo(() => invitationsQuery.data ?? [], [invitationsQuery.data]);

  const rolesQuery = useQuery({
    queryKey: queryKeys.team.roles(orgId ?? ''),
    enabled: Boolean(orgId),
    queryFn: () => orgsApi.listRoles(orgId!),
  });
  const inviteRoles = useMemo(() => {
    const actor = members.find((member) => {
      const userId = getMemberUserId(member);
      if (user?.id && userId === user.id) return true;
      const email = member.user?.email || member.email;
      return Boolean(user?.email && email && email.toLowerCase() === user.email.toLowerCase());
    });
    const actorPermissions = permissionsForRole(rolesQuery.data ?? [], actor?.role) ?? undefined;
    return assignableInviteRoles(rolesQuery.data, actorPermissions);
  }, [members, rolesQuery.data, user?.email, user?.id]);

  // Mutations
  const inviteMutation = useMutation({
    mutationFn: async ({ email, role }: { email: string; role: string }) => {
      if (!orgId) throw new ApiError('Organization is required', 400);
      return orgsApi.invite(orgId, { email, role });
    },
    onSuccess: () => {
      setInviteOpen(false);
      setInviteError(null);
      void queryClient.invalidateQueries({ queryKey: queryKeys.team.invitations(orgId!) });
    },
    onError: (err: unknown) => {
      setInviteError(err instanceof ApiError ? err.userMessage : 'Failed to send invitation');
    },
  });

  const updateOrgMutation = useMutation({
    mutationFn: async ({ name, slug }: { name: string; slug?: string }) => {
      if (!orgId) throw new ApiError('Organization is required', 400);
      return orgsApi.update(orgId, { name, slug: slug || undefined });
    },
    onSuccess: async () => {
      setEditOrgOpen(false);
      setEditOrgError(null);
      await refresh();
    },
    onError: (err: unknown) => {
      setEditOrgError(err instanceof ApiError ? err.userMessage : 'Failed to update organization');
    },
  });

  const deleteOrgMutation = useMutation({
    mutationFn: async () => {
      if (!orgId) throw new ApiError('Organization is required', 400);
      return orgsApi.delete(orgId);
    },
    onSuccess: async () => {
      setDeleteOrgOpen(false);
      await refresh();
    },
  });

  const changeRoleMutation = useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: 'owner' | 'member' }) => {
      if (!orgId) throw new ApiError('Organization is required', 400);
      return orgsApi.changeMemberRole(orgId, userId, role);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.team.members(orgId!) });
    },
  });

  const transferOwnershipMutation = useMutation({
    mutationFn: async (userId: string) => {
      if (!orgId) throw new ApiError('Organization is required', 400);
      return orgsApi.transferOwnership(orgId, userId);
    },
    onSuccess: async () => {
      setTransferTargetMember(null);
      void queryClient.invalidateQueries({ queryKey: queryKeys.team.members(orgId!) });
      await refresh();
    },
  });

  const removeMemberMutation = useMutation({
    mutationFn: async (userId: string) => {
      if (!orgId) throw new ApiError('Organization is required', 400);
      return orgsApi.removeMember(orgId, userId);
    },
    onSuccess: () => {
      setRemoveTargetMember(null);
      void queryClient.invalidateQueries({ queryKey: queryKeys.team.members(orgId!) });
    },
  });

  const revokeInviteMutation = useMutation({
    mutationFn: async (invitationId: string) => {
      if (!orgId) throw new ApiError('Organization is required', 400);
      return orgsApi.revokeInvitation(orgId, invitationId);
    },
    onSuccess: () => {
      setRevokeTargetInvite(null);
      void queryClient.invalidateQueries({ queryKey: queryKeys.team.invitations(orgId!) });
    },
  });

  const handleRefresh = async () => {
    await refresh();
    await Promise.all([membersQuery.refetch(), invitationsQuery.refetch()]);
  };

  // Determine owner privileges
  const isOwner =
    (activeOrg?.role || '').toLowerCase() === 'owner' ||
    members.some(
      (m) =>
        (m.role || '').toLowerCase() === 'owner' &&
        (getMemberUserId(m) === user?.id ||
          (m.email || m.user?.email || '').toLowerCase() === (user?.email || '').toLowerCase())
    );

  const isSyncing =
    membersQuery.isFetching || invitationsQuery.isFetching || tenantLoading;

  // 1. Loading Skeleton State
  if (tenantLoading) {
    return (
      <div className="space-y-4">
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
        <Skeleton className="h-16 w-full rounded-lg" />
        <Skeleton className="h-44 w-full rounded-lg" />
        <Skeleton className="h-52 w-full rounded-lg" />
      </div>
    );
  }

  // 2. Empty Organization State
  if (!activeOrg || !orgId) {
    return <NoOrganizationState />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={teamCopy.page.title}
        description="Manage organization workspace, projects, member access, and invitations."
        actions={
          <>
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={isSyncing}
            className="h-8 gap-1.5 px-2.5 text-xs font-mono"
          >
            <RefreshCw
              className={cn(
                'h-3 w-3',
                isSyncing ? 'animate-spin text-brand' : 'text-fg-muted'
              )}
            />
            <span>{isSyncing ? 'Syncing…' : operateCopy.common.refresh}</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setCreateProjectOpen(true)}
            className="h-8 gap-1.5 px-3 text-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{teamCopy.actions.newProject}</span>
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setInviteError(null);
              setInviteOpen(true);
            }}
            className="h-8 gap-1.5 px-3 text-xs font-medium"
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>{teamCopy.actions.inviteMember}</span>
          </Button>
          </>
        }
      />

      {/* 1. Organization Identity Row */}
      <OrgSummaryBar
        organization={activeOrg}
        projectsCount={projects.length}
        membersCount={members.length}
        isOwner={isOwner}
        onEdit={() => {
          setEditOrgError(null);
          setEditOrgOpen(true);
        }}
        onDelete={() => setDeleteOrgOpen(true)}
      />

      {/* 2. Projects Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold tracking-tight text-fg sm:text-base">
                {teamCopy.projects.title}
              </h2>
              <span className="rounded bg-surface-elevated px-1.5 py-0.5 font-mono text-[11px] font-medium text-fg-secondary border border-border">
                {projects.length}
              </span>
            </div>
            <p className="text-xs text-fg-secondary">
              {teamCopy.projects.description}
            </p>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setManageProjectsOpen(true)}
            className="h-8 px-2.5 text-xs text-fg hover:bg-surface-elevated"
          >
            <Settings2 className="h-3.5 w-3.5 mr-1.5 text-fg-muted" />
            {teamCopy.actions.manage}
          </Button>
        </div>

        <ProjectsTable
          projects={projects}
          activeProjectId={activeProjectId}
          selectedProject={selectedProject}
          onSelectRow={(p) =>
            setSelectedProject((prev) => (prev?.id === p.id ? null : p))
          }
          onSetActiveProject={(pId) => setActiveProjectId(pId)}
          onCreateProject={() => setCreateProjectOpen(true)}
        />
      </div>

      {/* 3. People & Access Section */}
      <div className="space-y-4">
        {/* Members Header */}
        <div className="space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold tracking-tight text-fg sm:text-base">
                  {teamCopy.members.title}
                </h2>
                <span className="rounded bg-surface-elevated px-1.5 py-0.5 font-mono text-[11px] font-medium text-fg-secondary border border-border">
                  {members.length}
                </span>
              </div>
              <p className="text-xs text-fg-secondary">
                {teamCopy.members.description}
              </p>
            </div>
            {featureFlags.enterpriseRbac ? (
              <Link
                href={ROUTES.roles}
                className="shrink-0 text-xs font-medium text-fg-muted hover:text-fg transition-colors"
              >
                {teamCopy.members.rolesLink} →
              </Link>
            ) : null}
          </div>

          <MembersTable
            members={members}
            isOwner={isOwner}
            currentUserId={user?.id}
            currentUserEmail={user?.email}
            onChangeRole={(uId, role) => changeRoleMutation.mutate({ userId: uId, role })}
            onTransferOwnership={(m) => setTransferTargetMember(m)}
            onRemoveMember={(m) => setRemoveTargetMember(m)}
            isMutating={
              changeRoleMutation.isPending ||
              transferOwnershipMutation.isPending ||
              removeMemberMutation.isPending
            }
          />
        </div>

        {/* Pending Invitations Subsection */}
        <div className="space-y-2 pt-2">
          <div className="flex items-center gap-2">
            <h3 className="text-xs font-semibold tracking-tight text-fg uppercase font-mono">
              Pending Invitations
            </h3>
            {invitations.length > 0 ? (
              <span className="rounded bg-warning/15 text-warning border border-warning/30 px-1.5 py-0.2 font-mono text-[10px] font-semibold">
                {invitations.length}
              </span>
            ) : (
              <span className="rounded bg-surface-elevated px-1.5 py-0.2 font-mono text-[10px] text-fg-muted border border-border">
                0
              </span>
            )}
          </div>

          <InvitationsTable
            invitations={invitations}
            onRevokeInvitation={(inv) => setRevokeTargetInvite(inv)}
            isMutating={revokeInviteMutation.isPending}
          />
        </div>
      </div>

      {/* MODALS & DIALOGS */}

      {/* Create Project Modal */}
      <CreateProjectModal
        isOpen={createProjectOpen}
        onClose={() => setCreateProjectOpen(false)}
      />

      {/* Manage Projects Modal */}
      <ManageProjectsModal
        isOpen={manageProjectsOpen}
        onClose={() => setManageProjectsOpen(false)}
      />

      {/* Edit Workspace Dialog */}
      <EditOrgDialog
        open={editOrgOpen}
        onClose={() => setEditOrgOpen(false)}
        initialName={activeOrg.name}
        initialSlug={activeOrg.slug}
        isPending={updateOrgMutation.isPending}
        error={editOrgError}
        onSave={async (name, slug) => {
          await updateOrgMutation.mutateAsync({ name, slug });
        }}
      />

      {/* Delete Workspace Safety Dialog */}
      <DeleteOrgDialog
        open={deleteOrgOpen}
        onClose={() => setDeleteOrgOpen(false)}
        orgName={activeOrg.name}
        orgSlug={activeOrg.slug}
        isPending={deleteOrgMutation.isPending}
        onConfirm={async () => {
          await deleteOrgMutation.mutateAsync();
        }}
      />

      {/* Invite Member Dialog */}
      <InviteMemberDialog
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        isPending={inviteMutation.isPending}
        error={inviteError}
        roles={inviteRoles}
        onInvite={async (email, role) => {
          await inviteMutation.mutateAsync({ email, role });
        }}
      />

      {/* Transfer Ownership Dialog */}
      {transferTargetMember ? (
        <TransferOwnershipDialog
          open={Boolean(transferTargetMember)}
          onClose={() => setTransferTargetMember(null)}
          memberName={
            transferTargetMember.user?.name ||
            transferTargetMember.name ||
            transferTargetMember.user?.email ||
            transferTargetMember.email ||
            'Member'
          }
          memberEmail={
            transferTargetMember.user?.email || transferTargetMember.email || '—'
          }
          isPending={transferOwnershipMutation.isPending}
          onConfirm={async () => {
            const targetId = getMemberUserId(transferTargetMember);
            if (targetId) {
              await transferOwnershipMutation.mutateAsync(targetId);
            }
          }}
        />
      ) : null}

      {/* Remove Member Dialog */}
      {removeTargetMember ? (
        <RemoveMemberDialog
          open={Boolean(removeTargetMember)}
          onClose={() => setRemoveTargetMember(null)}
          memberName={
            removeTargetMember.user?.name ||
            removeTargetMember.name ||
            removeTargetMember.user?.email ||
            removeTargetMember.email ||
            'Member'
          }
          memberEmail={
            removeTargetMember.user?.email || removeTargetMember.email || '—'
          }
          isPending={removeMemberMutation.isPending}
          onConfirm={async () => {
            const targetId = getMemberUserId(removeTargetMember);
            if (targetId) {
              await removeMemberMutation.mutateAsync(targetId);
            }
          }}
        />
      ) : null}

      {/* Revoke Invitation Dialog */}
      {revokeTargetInvite ? (
        <RevokeInviteDialog
          open={Boolean(revokeTargetInvite)}
          onClose={() => setRevokeTargetInvite(null)}
          email={revokeTargetInvite.email}
          isPending={revokeInviteMutation.isPending}
          onConfirm={async () => {
            await revokeInviteMutation.mutateAsync(revokeTargetInvite.id);
          }}
        />
      ) : null}
    </div>
  );
}
