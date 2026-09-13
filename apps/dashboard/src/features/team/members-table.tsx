'use client';

import { useState, type MouseEvent } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ActionMenu, type ActionMenuItem } from '@/components/ui/action-menu';
import {
  Users,
  Shield,
  ShieldCheck,
  Copy,
  Check,
  MoreVertical,
  ArrowRightLeft,
  UserMinus,
} from 'lucide-react';
import { Member } from './types';
import { teamCopy } from '@/config/team';

interface MembersTableProps {
  members: Member[];
  isOwner: boolean;
  currentUserId?: string;
  currentUserEmail?: string;
  onChangeRole: (userId: string, role: 'owner' | 'member') => void;
  onTransferOwnership: (member: Member) => void;
  onRemoveMember: (member: Member) => void;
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

function buildMemberMenuItems(params: {
  member: Member;
  userId: string;
  role: 'owner' | 'member';
  isMutating: boolean;
  onChangeRole: (userId: string, role: 'owner' | 'member') => void;
  onTransferOwnership: (member: Member) => void;
  onRemoveMember: (member: Member) => void;
}): ActionMenuItem[] {
  const {
    member,
    userId,
    role,
    isMutating,
    onChangeRole,
    onTransferOwnership,
    onRemoveMember,
  } = params;

  const items: ActionMenuItem[] = [
    role !== 'owner'
      ? {
          id: 'make-owner',
          label: teamCopy.members.makeOwner,
          icon: <ShieldCheck className="h-3.5 w-3.5 text-fg-muted" />,
          disabled: isMutating,
          onSelect: () => onChangeRole(userId, 'owner'),
        }
      : {
          id: 'make-member',
          label: teamCopy.members.makeMember,
          icon: <Shield className="h-3.5 w-3.5 text-fg-muted" />,
          disabled: isMutating,
          onSelect: () => onChangeRole(userId, 'member'),
        },
  ];

  if (role !== 'owner') {
    items.push({
      id: 'transfer',
      label: teamCopy.members.transfer,
      icon: <ArrowRightLeft className="h-3.5 w-3.5 text-fg-muted" />,
      disabled: isMutating,
      onSelect: () => onTransferOwnership(member),
    });
  }

  items.push({
    id: 'remove',
    label: teamCopy.members.remove,
    icon: <UserMinus className="h-3.5 w-3.5" />,
    danger: true,
    disabled: isMutating,
    separatorBefore: true,
    onSelect: () => onRemoveMember(member),
  });

  return items;
}

export function MembersTable({
  members,
  isOwner,
  currentUserId,
  currentUserEmail,
  onChangeRole,
  onTransferOwnership,
  onRemoveMember,
  isMutating = false,
}: MembersTableProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const handleCopy = (e: MouseEvent, text: string, id: string) => {
    e.stopPropagation();
    void navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  if (members.length === 0) {
    return (
      <div className="rounded-lg border border-border/70 bg-surface/50 p-4 text-center">
        <div className="flex items-center justify-center gap-2 text-xs text-fg-muted">
          <Users className="h-3.5 w-3.5" />
          <span>No members found.</span>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-surface">
      {/* Desktop & Tablet Table */}
      <div className="hidden sm:block">
        <Table>
          <TableHeader className="bg-surface-elevated/40">
            <TableRow className="border-b border-border">
              <TableHead className="h-9 px-4 text-xs font-medium text-fg-muted">
                Member
              </TableHead>
              <TableHead className="h-9 px-4 text-xs font-medium text-fg-muted">
                Role
              </TableHead>
              <TableHead className="h-9 px-4 text-xs font-medium text-fg-muted">
                User ID
              </TableHead>
              <TableHead className="h-9 px-4 text-right text-xs font-medium text-fg-muted">
                Actions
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
              const isMenuOpen = openMenuId === userId;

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

                  {/* Role Badge */}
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
                      <ActionMenu
                        open={isMenuOpen}
                        onOpenChange={(next) => setOpenMenuId(next ? userId : null)}
                        aria-label="Member actions"
                        width={192}
                        items={buildMemberMenuItems({
                          member: m,
                          userId,
                          role,
                          isMutating,
                          onChangeRole,
                          onTransferOwnership,
                          onRemoveMember,
                        })}
                        trigger={
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-fg-muted hover:text-fg hover:bg-surface-elevated"
                            aria-label="Member actions"
                          >
                            <MoreVertical className="h-3.5 w-3.5" />
                          </Button>
                        }
                      />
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

      {/* Mobile Card List (<640px) */}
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
                      <span className="font-semibold text-xs text-fg truncate">{name}</span>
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
                    <UserMinus className="h-3 w-3 mr-1" />
                    {teamCopy.members.remove}
                  </Button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
