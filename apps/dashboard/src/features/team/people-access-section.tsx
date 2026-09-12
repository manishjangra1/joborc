'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Users,
  UserPlus,
  Mail,
  MoreVertical,
  Shield,
  ShieldCheck,
  UserMinus,
  ArrowRightLeft,
  Clock,
  Trash2,
  Copy,
  Check,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { Member, Invitation } from './types';
import { teamCopy } from '@/config/team';
import { formatRelativeTime } from '@/lib/format';
import { cn } from '@/lib/utils';

interface PeopleAccessSectionProps {
  members: Member[];
  invitations: Invitation[];
  isMembersLoading: boolean;
  isInvitationsLoading: boolean;
  membersError: string | null;
  invitationsError: string | null;
  currentUserId?: string;
  currentUserEmail?: string;
  isOwner: boolean;
  onInvite: () => void;
  onChangeRole: (userId: string, role: 'owner' | 'member') => void;
  onTransferOwnership: (member: Member) => void;
  onRemoveMember: (member: Member) => void;
  onRevokeInvitation: (invitation: Invitation) => void;
  isMutating?: boolean;
}

function getMemberInitials(name?: string, email?: string): string {
  if (name && name.trim()) {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  }
  if (email && email.trim()) {
    return email.slice(0, 2).toUpperCase();
  }
  return 'U';
}

function getMemberUserId(m: Member): string {
  return m.userId || m.id || '';
}

export function PeopleAccessSection({
  members,
  invitations,
  isMembersLoading,
  isInvitationsLoading,
  membersError,
  invitationsError,
  currentUserId,
  currentUserEmail,
  isOwner,
  onInvite,
  onChangeRole,
  onTransferOwnership,
  onRemoveMember,
  onRevokeInvitation,
  isMutating = false,
}: PeopleAccessSectionProps) {
  const [activeTab, setActiveTab] = useState<'members' | 'invitations'>('members');
  const [openMenuUserId, setOpenMenuUserId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpenMenuUserId(null);
      }
    }
    if (openMenuUserId) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [openMenuUserId]);

  const handleCopy = (e: React.MouseEvent, text: string, id: string) => {
    e.stopPropagation();
    void navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="space-y-3">
      {/* Section Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold tracking-tight text-fg sm:text-base">
              People & access
            </h3>
            <span className="rounded bg-surface-elevated px-1.5 py-0.5 font-mono text-[11px] font-medium text-fg-secondary border border-border">
              {members.length + invitations.length}
            </span>
          </div>
          <p className="text-xs text-fg-secondary">
            Manage organization members, role permissions, and pending invitations.
          </p>
        </div>

        {/* Action button */}
        <div className="flex items-center gap-2 self-start sm:self-center">
          <Button
            variant="primary"
            size="sm"
            onClick={onInvite}
            className="h-8 px-3 text-xs"
          >
            <UserPlus className="h-3.5 w-3.5 mr-1" />
            {teamCopy.actions.inviteMember}
          </Button>
        </div>
      </div>

      {/* Access Surface Container */}
      <div className="overflow-hidden rounded-[var(--jobinn-radius-sm)] border border-border bg-surface">
        {/* Tab switcher header */}
        <div className="flex items-center justify-between border-b border-border bg-surface-elevated/30 px-3 sm:px-4">
          <div className="flex items-center gap-1 -mb-px">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'members'}
              onClick={() => setActiveTab('members')}
              className={cn(
                'flex items-center gap-1.5 border-b-2 py-2.5 px-3 text-xs font-medium transition-colors',
                activeTab === 'members'
                  ? 'border-brand text-fg font-semibold'
                  : 'border-transparent text-fg-secondary hover:text-fg'
              )}
            >
              <Users className="h-3.5 w-3.5" />
              <span>Members</span>
              <span className="rounded bg-surface-elevated px-1.5 py-0.2 font-mono text-[10px] text-fg-secondary border border-border">
                {members.length}
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'invitations'}
              onClick={() => setActiveTab('invitations')}
              className={cn(
                'flex items-center gap-1.5 border-b-2 py-2.5 px-3 text-xs font-medium transition-colors',
                activeTab === 'invitations'
                  ? 'border-brand text-fg font-semibold'
                  : 'border-transparent text-fg-secondary hover:text-fg'
              )}
            >
              <Mail className="h-3.5 w-3.5" />
              <span>Pending invitations</span>
              {invitations.length > 0 ? (
                <span className="rounded bg-warning/15 text-warning border border-warning/30 px-1.5 py-0.2 font-mono text-[10px] font-semibold">
                  {invitations.length}
                </span>
              ) : (
                <span className="rounded bg-surface-elevated px-1.5 py-0.2 font-mono text-[10px] text-fg-muted border border-border">
                  0
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Tab 1: Members */}
        {activeTab === 'members' && (
          <div>
            {isMembersLoading ? (
              <div className="p-4 space-y-3">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : membersError ? (
              <div className="p-4">
                <div className="flex items-center gap-2 rounded-[var(--jobinn-radius-sm)] border border-danger/20 bg-danger/10 p-3 text-xs text-danger">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{membersError}</span>
                </div>
              </div>
            ) : members.length === 0 ? (
              <div className="p-8 text-center">
                <EmptyState
                  icon={<Users className="h-7 w-7 text-fg-muted" />}
                  title="No members returned"
                  description="Invite teammates to collaborate on background queues and job execution."
                  action={
                    <Button variant="primary" size="sm" onClick={onInvite}>
                      <UserPlus className="h-3.5 w-3.5 mr-1.5" />
                      {teamCopy.actions.inviteMember}
                    </Button>
                  }
                />
              </div>
            ) : (
              <>
                {/* Desktop & Tablet Table */}
                <div className="hidden sm:block">
                  <Table>
                    <TableHeader className="bg-surface-elevated/40">
                      <TableRow className="border-b border-border">
                        <TableHead className="h-9 px-4 text-xs font-medium text-fg-muted">
                          {teamCopy.members.columns.member}
                        </TableHead>
                        <TableHead className="h-9 px-4 text-xs font-medium text-fg-muted">
                          {teamCopy.members.columns.role}
                        </TableHead>
                        <TableHead className="h-9 px-4 text-xs font-medium text-fg-muted">
                          User ID
                        </TableHead>
                        <TableHead className="h-9 px-4 text-right text-xs font-medium text-fg-muted">
                          {teamCopy.members.columns.actions}
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {members.map((m) => {
                        const userId = getMemberUserId(m);
                        const email = m.user?.email || m.email || '—';
                        const name = m.user?.name || m.name || email.split('@')[0] || 'User';
                        const role = (m.role || 'member') as 'owner' | 'member';
                        const isSelf =
                          Boolean(userId && currentUserId && userId === currentUserId) ||
                          Boolean(
                            currentUserEmail &&
                              email.toLowerCase() === currentUserEmail.toLowerCase()
                          );
                        const isMenuOpen = openMenuUserId === userId;

                        return (
                          <TableRow
                            key={userId || email}
                            className="group h-12 transition-colors hover:bg-surface-elevated/60"
                          >
                            {/* Member Identity */}
                            <TableCell className="px-4 py-2">
                              <div className="flex items-center gap-2.5">
                                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border bg-surface-elevated font-mono text-[11px] font-semibold text-fg">
                                  {getMemberInitials(name, email)}
                                </div>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-medium text-xs text-fg truncate">
                                      {name}
                                    </span>
                                    {isSelf && (
                                      <span className="rounded bg-surface-elevated px-1 py-0.2 font-mono text-[9px] text-fg-muted border border-border">
                                        you
                                      </span>
                                    )}
                                  </div>
                                  <div className="font-mono text-[11px] text-fg-muted truncate">
                                    {email}
                                  </div>
                                </div>
                              </div>
                            </TableCell>

                            {/* Role */}
                            <TableCell className="px-4 py-2">
                              <Badge
                                variant={role === 'owner' ? 'neutral' : 'default'}
                                className="capitalize text-[10px]"
                              >
                                {role === 'owner' ? (
                                  <ShieldCheck className="h-3 w-3 mr-1 text-fg-muted" />
                                ) : (
                                  <Shield className="h-3 w-3 mr-1 text-fg-muted" />
                                )}
                                {role}
                              </Badge>
                            </TableCell>

                            {/* User ID (with copy) */}
                            <TableCell className="px-4 py-2">
                              {userId ? (
                                <div className="flex items-center gap-1.5 font-mono text-xs text-fg-muted">
                                  <span className="truncate max-w-[130px]">{userId}</span>
                                  <button
                                    type="button"
                                    onClick={(e) => handleCopy(e, userId, userId)}
                                    className="opacity-0 group-hover:opacity-100 p-1 hover:bg-surface-elevated rounded text-fg-muted hover:text-fg transition-all"
                                    title="Copy user ID"
                                  >
                                    {copiedId === userId ? (
                                      <Check className="h-3 w-3 text-emerald-500" />
                                    ) : (
                                      <Copy className="h-3 w-3" />
                                    )}
                                  </button>
                                </div>
                              ) : (
                                <span className="font-mono text-xs text-fg-muted">—</span>
                              )}
                            </TableCell>

                            {/* Actions */}
                            <TableCell className="px-4 py-2 text-right">
                              {isOwner && !isSelf && userId ? (
                                <div className="relative inline-block" ref={isMenuOpen ? menuRef : null}>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-7 w-7 text-fg-muted hover:text-fg hover:bg-surface-elevated"
                                    onClick={() =>
                                      setOpenMenuUserId(isMenuOpen ? null : userId)
                                    }
                                    aria-label="Member actions"
                                  >
                                    <MoreVertical className="h-3.5 w-3.5" />
                                  </Button>

                                  {isMenuOpen && (
                                    <div
                                      className="absolute right-0 z-50 mt-1 w-48 rounded-[var(--jobinn-radius-sm)] border border-border bg-surface py-1 shadow-[var(--jobinn-shadow-dropdown)] text-xs animate-in fade-in-50 zoom-in-95 duration-100 text-left"
                                      role="menu"
                                    >
                                      {role !== 'owner' ? (
                                        <button
                                          type="button"
                                          disabled={isMutating}
                                          className="flex w-full items-center gap-2 px-3 py-2 text-fg hover:bg-surface-elevated transition-colors disabled:opacity-50"
                                          onClick={() => {
                                            setOpenMenuUserId(null);
                                            onChangeRole(userId, 'owner');
                                          }}
                                          role="menuitem"
                                        >
                                          <ShieldCheck className="h-3.5 w-3.5 text-fg-muted" />
                                          {teamCopy.members.makeOwner}
                                        </button>
                                      ) : (
                                        <button
                                          type="button"
                                          disabled={isMutating}
                                          className="flex w-full items-center gap-2 px-3 py-2 text-fg hover:bg-surface-elevated transition-colors disabled:opacity-50"
                                          onClick={() => {
                                            setOpenMenuUserId(null);
                                            onChangeRole(userId, 'member');
                                          }}
                                          role="menuitem"
                                        >
                                          <Shield className="h-3.5 w-3.5 text-fg-muted" />
                                          {teamCopy.members.makeMember}
                                        </button>
                                      )}

                                      {role !== 'owner' && (
                                        <button
                                          type="button"
                                          disabled={isMutating}
                                          className="flex w-full items-center gap-2 px-3 py-2 text-fg hover:bg-surface-elevated transition-colors disabled:opacity-50"
                                          onClick={() => {
                                            setOpenMenuUserId(null);
                                            onTransferOwnership(m);
                                          }}
                                          role="menuitem"
                                        >
                                          <ArrowRightLeft className="h-3.5 w-3.5 text-fg-muted" />
                                          {teamCopy.members.transfer}
                                        </button>
                                      )}

                                      <div className="my-1 border-t border-border" role="separator" />

                                      <button
                                        type="button"
                                        disabled={isMutating}
                                        className="flex w-full items-center gap-2 px-3 py-2 text-danger hover:bg-danger/10 transition-colors disabled:opacity-50"
                                        onClick={() => {
                                          setOpenMenuUserId(null);
                                          onRemoveMember(m);
                                        }}
                                        role="menuitem"
                                      >
                                        <UserMinus className="h-3.5 w-3.5" />
                                        {teamCopy.members.remove}
                                      </button>
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <span className="text-xs text-fg-muted font-mono">—</span>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>

                {/* Mobile View (<640px) */}
                <div className="sm:hidden divide-y divide-border">
                  {members.map((m) => {
                    const userId = getMemberUserId(m);
                    const email = m.user?.email || m.email || '—';
                    const name = m.user?.name || m.name || email.split('@')[0] || 'User';
                    const role = (m.role || 'member') as 'owner' | 'member';
                    const isSelf =
                      Boolean(userId && currentUserId && userId === currentUserId) ||
                      Boolean(
                        currentUserEmail &&
                          email.toLowerCase() === currentUserEmail.toLowerCase()
                      );

                    return (
                      <div key={userId || email} className="p-3 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-surface-elevated font-mono text-xs font-semibold text-fg">
                              {getMemberInitials(name, email)}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="font-semibold text-xs text-fg truncate">
                                  {name}
                                </span>
                                {isSelf && (
                                  <span className="rounded bg-surface-elevated px-1 py-0.2 font-mono text-[9px] text-fg-muted border border-border">
                                    you
                                  </span>
                                )}
                              </div>
                              <p className="font-mono text-[11px] text-fg-muted truncate">{email}</p>
                            </div>
                          </div>

                          <Badge
                            variant={role === 'owner' ? 'neutral' : 'default'}
                            className="capitalize text-[10px] shrink-0"
                          >
                            {role}
                          </Badge>
                        </div>

                        {/* Mobile Actions for Owner */}
                        {isOwner && !isSelf && userId && (
                          <div className="flex items-center justify-end gap-1.5 pt-1.5 border-t border-border/40 text-xs">
                            {role !== 'owner' ? (
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-7 text-xs"
                                disabled={isMutating}
                                onClick={() => onChangeRole(userId, 'owner')}
                              >
                                {teamCopy.members.makeOwner}
                              </Button>
                            ) : (
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-7 text-xs"
                                disabled={isMutating}
                                onClick={() => onChangeRole(userId, 'member')}
                              >
                                {teamCopy.members.makeMember}
                              </Button>
                            )}

                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 text-xs text-danger hover:bg-danger/10"
                              disabled={isMutating}
                              onClick={() => onRemoveMember(m)}
                            >
                              <Trash2 className="h-3 w-3 mr-1" />
                              {teamCopy.members.remove}
                            </Button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}

        {/* Tab 2: Pending Invitations */}
        {activeTab === 'invitations' && (
          <div>
            {isInvitationsLoading ? (
              <div className="p-4 space-y-3">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : invitationsError ? (
              <div className="p-4">
                <div className="flex items-center gap-2 rounded-[var(--jobinn-radius-sm)] border border-danger/20 bg-danger/10 p-3 text-xs text-danger">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{invitationsError}</span>
                </div>
              </div>
            ) : invitations.length === 0 ? (
              <div className="p-8 text-center">
                <EmptyState
                  icon={<Mail className="h-7 w-7 text-fg-muted" />}
                  title="No pending invitations"
                  description="Invited teammates will appear here until they accept their invitation token."
                  action={
                    <Button variant="primary" size="sm" onClick={onInvite}>
                      <UserPlus className="h-3.5 w-3.5 mr-1.5" />
                      {teamCopy.actions.inviteMember}
                    </Button>
                  }
                />
              </div>
            ) : (
              <>
                {/* Desktop & Tablet Table */}
                <div className="hidden sm:block">
                  <Table>
                    <TableHeader className="bg-surface-elevated/40">
                      <TableRow className="border-b border-border">
                        <TableHead className="h-9 px-4 text-xs font-medium text-fg-muted">
                          {teamCopy.invitations.columns.email}
                        </TableHead>
                        <TableHead className="h-9 px-4 text-xs font-medium text-fg-muted">
                          {teamCopy.invitations.columns.role}
                        </TableHead>
                        <TableHead className="h-9 px-4 text-xs font-medium text-fg-muted">
                          {teamCopy.invitations.columns.expires}
                        </TableHead>
                        <TableHead className="h-9 px-4 text-xs font-medium text-fg-muted">
                          Status
                        </TableHead>
                        <TableHead className="h-9 px-4 text-right text-xs font-medium text-fg-muted">
                          {teamCopy.invitations.columns.actions}
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {invitations.map((inv) => (
                        <TableRow
                          key={inv.id}
                          className="group h-12 transition-colors hover:bg-surface-elevated/60"
                        >
                          <TableCell className="px-4 py-2">
                            <div className="flex items-center gap-2">
                              <Mail className="h-3.5 w-3.5 text-fg-muted shrink-0" />
                              <span className="font-mono text-xs text-fg">{inv.email}</span>
                            </div>
                          </TableCell>

                          <TableCell className="px-4 py-2">
                            <Badge variant="default" className="capitalize text-[10px]">
                              {inv.role || 'member'}
                            </Badge>
                          </TableCell>

                          <TableCell className="px-4 py-2 text-xs text-fg-muted font-mono">
                            {inv.expiresAt ? formatRelativeTime(inv.expiresAt) : '—'}
                          </TableCell>

                          <TableCell className="px-4 py-2">
                            <Badge variant="warning" className="gap-1 text-[10px]">
                              <Clock className="h-2.5 w-2.5" />
                              Pending
                            </Badge>
                          </TableCell>

                          <TableCell className="px-4 py-2 text-right">
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={isMutating}
                              onClick={() => onRevokeInvitation(inv)}
                              className="h-7 px-2 text-xs text-danger/80 hover:text-danger hover:bg-danger/10"
                            >
                              <Trash2 className="h-3.5 w-3.5 mr-1" />
                              {teamCopy.invitations.revoke}
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {/* Mobile View (<640px) */}
                <div className="sm:hidden divide-y divide-border">
                  {invitations.map((inv) => (
                    <div key={inv.id} className="p-3 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 font-mono text-xs text-fg truncate">
                            <Mail className="h-3.5 w-3.5 text-fg-muted shrink-0" />
                            <span className="truncate">{inv.email}</span>
                          </div>
                          <p className="text-[11px] text-fg-muted mt-0.5">
                            Expires: {inv.expiresAt ? formatRelativeTime(inv.expiresAt) : '—'}
                          </p>
                        </div>

                        <Badge variant="warning" className="gap-1 text-[10px] shrink-0">
                          <Clock className="h-2.5 w-2.5" />
                          Pending
                        </Badge>
                      </div>

                      <div className="flex items-center justify-between pt-1 border-t border-border/40 text-[11px]">
                        <Badge variant="default" className="text-[10px] capitalize">
                          {inv.role || 'member'}
                        </Badge>

                        <Button
                          variant="outline"
                          size="sm"
                          disabled={isMutating}
                          onClick={() => onRevokeInvitation(inv)}
                          className="h-7 text-xs text-danger hover:bg-danger/10"
                        >
                          <Trash2 className="h-3 w-3 mr-1" />
                          {teamCopy.invitations.revoke}
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
