'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PageFrame } from '@jobinn/ui';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { NoOrganizationState } from '@/components/ui/no-organization-state';
import { useTenant } from '@/components/providers/tenant-provider';
import { ApiError, orgsApi } from '@/lib/api';
import { teamCopy } from '@/config/team';
import { CreateProjectModal } from '@/components/modals/create-project-modal';
import { ManageProjectsModal } from '@/components/modals/manage-projects-modal';
import {
  OrgSummaryBar,
  ProjectsSection,
  PeopleAccessSection,
  EditOrgDialog,
  DeleteOrgDialog,
  InviteMemberDialog,
  TransferOwnershipDialog,
  RemoveMemberDialog,
  RevokeInviteDialog,
  type Member,
  type Invitation,
} from '@/features/team';
import { Plus } from 'lucide-react';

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
  const queryClient = useQueryClient();
  const orgId = activeOrg?.id;

  // Modals & Dialogs State
  const [createProjectOpen, setCreateProjectOpen] = useState(false);
  const [manageProjectsOpen, setManageProjectsOpen] = useState(false);
  const [editOrgOpen, setEditOrgOpen] = useState(false);
  const [deleteOrgOpen, setDeleteOrgOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);

  const [transferTargetMember, setTransferTargetMember] = useState<Member | null>(null);
  const [removeTargetMember, setRemoveTargetMember] = useState<Member | null>(null);
  const [revokeTargetInvite, setRevokeTargetInvite] = useState<Invitation | null>(null);

  // Form error states
  const [editOrgError, setEditOrgError] = useState<string | null>(null);
  const [inviteError, setInviteError] = useState<string | null>(null);

  // 1. Fetch Organization Members
  const membersQuery = useQuery({
    queryKey: ['org-members', orgId],
    enabled: Boolean(orgId),
    queryFn: async () => (await orgsApi.listMembers(orgId!)) as Member[],
  });

  // 2. Fetch Organization Invitations
  const invitationsQuery = useQuery({
    queryKey: ['org-invitations', orgId],
    enabled: Boolean(orgId),
    queryFn: async () => (await orgsApi.listInvitations(orgId!)) as Invitation[],
  });

  // Mutation: Invite Member
  const inviteMutation = useMutation({
    mutationFn: async ({ email, role }: { email: string; role: 'owner' | 'member' }) => {
      if (!orgId) throw new ApiError('Organization is required', 400);
      return orgsApi.invite(orgId, { email, role });
    },
    onSuccess: () => {
      setInviteOpen(false);
      setInviteError(null);
      void queryClient.invalidateQueries({ queryKey: ['org-invitations', orgId] });
    },
    onError: (err: unknown) => {
      setInviteError(err instanceof ApiError ? err.userMessage : 'Failed to send invitation');
    },
  });

  // Mutation: Update Organization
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

  // Mutation: Delete Organization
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

  // Mutation: Change Role
  const changeRoleMutation = useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: 'owner' | 'member' }) => {
      if (!orgId) throw new ApiError('Organization is required', 400);
      return orgsApi.changeMemberRole(orgId, userId, role);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['org-members', orgId] });
    },
  });

  // Mutation: Transfer Ownership
  const transferOwnershipMutation = useMutation({
    mutationFn: async (userId: string) => {
      if (!orgId) throw new ApiError('Organization is required', 400);
      return orgsApi.transferOwnership(orgId, userId);
    },
    onSuccess: async () => {
      setTransferTargetMember(null);
      void queryClient.invalidateQueries({ queryKey: ['org-members', orgId] });
      await refresh();
    },
  });

  // Mutation: Remove Member
  const removeMemberMutation = useMutation({
    mutationFn: async (userId: string) => {
      if (!orgId) throw new ApiError('Organization is required', 400);
      return orgsApi.removeMember(orgId, userId);
    },
    onSuccess: () => {
      setRemoveTargetMember(null);
      void queryClient.invalidateQueries({ queryKey: ['org-members', orgId] });
    },
  });

  // Mutation: Revoke Invitation
  const revokeInviteMutation = useMutation({
    mutationFn: async (invitationId: string) => {
      if (!orgId) throw new ApiError('Organization is required', 400);
      return orgsApi.revokeInvitation(orgId, invitationId);
    },
    onSuccess: () => {
      setRevokeTargetInvite(null);
      void queryClient.invalidateQueries({ queryKey: ['org-invitations', orgId] });
    },
  });

  // 1. Loading State
  if (tenantLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between pb-3 border-b border-border/80">
          <div className="space-y-1.5">
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-4 w-72" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-8 w-24" />
            <Skeleton className="h-8 w-28" />
          </div>
        </div>
        <Skeleton className="h-20 w-full rounded-[var(--jobinn-radius-sm)]" />
        <Skeleton className="h-56 w-full rounded-[var(--jobinn-radius-sm)]" />
        <Skeleton className="h-64 w-full rounded-[var(--jobinn-radius-sm)]" />
      </div>
    );
  }

  // 2. Empty Organization State
  if (!activeOrg || !orgId) {
    return <NoOrganizationState />;
  }

  const members = membersQuery.data ?? [];
  const invitations = invitationsQuery.data ?? [];

  // Determine owner privileges
  const isOwner =
    (activeOrg?.role || '').toLowerCase() === 'owner' ||
    members.some(
      (m) =>
        (m.role || '').toLowerCase() === 'owner' &&
        (getMemberUserId(m) === user?.id ||
          (m.email || m.user?.email || '').toLowerCase() === (user?.email || '').toLowerCase())
    );

  const isAnyMutationPending =
    changeRoleMutation.isPending ||
    transferOwnershipMutation.isPending ||
    removeMemberMutation.isPending ||
    revokeInviteMutation.isPending;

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
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCreateProjectOpen(true)}
            className="h-8 px-3 text-xs"
          >
            <Plus className="h-3.5 w-3.5 mr-1" />
            {teamCopy.actions.newProject}
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setInviteError(null);
              setInviteOpen(true);
            }}
            className="h-8 px-3 text-xs"
          >
            <Plus className="h-3.5 w-3.5 mr-1" />
            {teamCopy.actions.inviteMember}
          </Button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* 1. Organization Identity Summary Bar */}
        <OrgSummaryBar
          organization={{
            id: activeOrg.id,
            name: activeOrg.name,
            slug: activeOrg.slug,
            role: activeOrg.role,
          }}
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
        <ProjectsSection
          projects={projects}
          activeProjectId={activeProjectId}
          onSelectProject={(projectId) => setActiveProjectId(projectId)}
          onCreateProject={() => setCreateProjectOpen(true)}
          onManageProjects={() => setManageProjectsOpen(true)}
        />

        {/* 3. People & Access Section (Unified Members + Pending Invitations) */}
        <PeopleAccessSection
          members={members}
          invitations={invitations}
          isMembersLoading={membersQuery.isLoading}
          isInvitationsLoading={invitationsQuery.isLoading}
          membersError={
            membersQuery.isError
              ? membersQuery.error instanceof ApiError
                ? membersQuery.error.userMessage
                : 'Failed to load members'
              : null
          }
          invitationsError={
            invitationsQuery.isError
              ? invitationsQuery.error instanceof ApiError
                ? invitationsQuery.error.userMessage
                : 'Failed to load invitations'
              : null
          }
          currentUserId={user?.id}
          currentUserEmail={user?.email}
          isOwner={isOwner}
          onInvite={() => {
            setInviteError(null);
            setInviteOpen(true);
          }}
          onChangeRole={(userId, role) => changeRoleMutation.mutate({ userId, role })}
          onTransferOwnership={(member) => setTransferTargetMember(member)}
          onRemoveMember={(member) => setRemoveTargetMember(member)}
          onRevokeInvitation={(invitation) => setRevokeTargetInvite(invitation)}
          isMutating={isAnyMutationPending}
        />
      </div>

      {/* MODALS & DIALOGS */}

      {/* Project Modals */}
      <CreateProjectModal
        isOpen={createProjectOpen}
        onClose={() => setCreateProjectOpen(false)}
      />
      <ManageProjectsModal
        isOpen={manageProjectsOpen}
        onClose={() => setManageProjectsOpen(false)}
      />

      {/* Edit Organization Dialog */}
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

      {/* Delete Organization Safety Dialog */}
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
        onInvite={async (email, role) => {
          await inviteMutation.mutateAsync({ email, role });
        }}
      />

      {/* Transfer Ownership Confirmation Dialog */}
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

      {/* Remove Member Confirmation Dialog */}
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

      {/* Revoke Invitation Confirmation Dialog */}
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
    </PageFrame>
  );
}
