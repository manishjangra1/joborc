'use client';

import * as React from 'react';
import { useState, useRef, useEffect } from 'react';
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
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpenMenuId(null);
      }
    }
    if (openMenuId) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [openMenuId]);

  const handleCopy = (e: React.MouseEvent, text: string, id: string) => {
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
                      <div className="relative inline-block" ref={isMenuOpen ? menuRef : null}>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-fg-muted hover:text-fg hover:bg-surface-elevated"
                          onClick={() => setOpenMenuId(isMenuOpen ? null : userId)}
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
                                  setOpenMenuId(null);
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
                                  setOpenMenuId(null);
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
                                  setOpenMenuId(null);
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
                                setOpenMenuId(null);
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
