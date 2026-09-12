'use client';

import * as React from 'react';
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
import { Mail, Clock, Trash2 } from 'lucide-react';
import { Invitation } from './types';
import { formatRelativeTime } from '@/lib/format';

interface InvitationsTableProps {
  invitations: Invitation[];
  onRevokeInvitation: (invitation: Invitation) => void;
  isMutating?: boolean;
}

export function InvitationsTable({
  invitations,
  onRevokeInvitation,
  isMutating = false,
}: InvitationsTableProps) {
  if (invitations.length === 0) {
    return (
      <div className="rounded-lg border border-border/70 bg-surface/50 p-4 text-center">
        <div className="flex items-center justify-center gap-2 text-xs text-fg-muted">
          <Mail className="h-3.5 w-3.5" />
          <span>No pending invitations. Teammates invited to this workspace will appear here until they accept.</span>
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
                Invited Email
              </TableHead>
              <TableHead className="h-9 px-4 text-xs font-medium text-fg-muted">
                Assigned Role
              </TableHead>
              <TableHead className="h-9 px-4 text-xs font-medium text-fg-muted">
                Expires
              </TableHead>
              <TableHead className="h-9 px-4 text-xs font-medium text-fg-muted">
                Status
              </TableHead>
              <TableHead className="h-9 px-4 text-right text-xs font-medium text-fg-muted">
                Action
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
                    Revoke
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Mobile Card List (<640px) */}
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
                Revoke
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
