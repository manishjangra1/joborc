'use client';

import React, { useState, useEffect } from 'react';
import { Dialog } from '@joborc/ui';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { UserPlus, Loader2, AlertCircle } from 'lucide-react';
import { teamCopy } from '@/config/team';

interface InviteMemberDialogProps {
  open: boolean;
  onClose: () => void;
  isPending: boolean;
  error: string | null;
  onInvite: (email: string, role: 'owner' | 'member') => Promise<void>;
}

export function InviteMemberDialog({
  open,
  onClose,
  isPending,
  error,
  onInvite,
}: InviteMemberDialogProps) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'owner' | 'member'>('member');

  useEffect(() => {
    if (open) {
      setEmail('');
      setRole('member');
    }
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    await onInvite(email.trim(), role);
  };

  return (
    <Dialog
      open={open}
      onClose={() => {
        if (!isPending) onClose();
      }}
      title={teamCopy.inviteDialog.title}
      footer={
        <div className="flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            disabled={isPending}
          >
            {teamCopy.inviteDialog.cancel}
          </Button>
          <Button
            type="submit"
            form="invite-member-form"
            variant="primary"
            size="sm"
            disabled={isPending || !email.trim()}
          >
            {isPending ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                Sending…
              </>
            ) : (
              teamCopy.inviteDialog.submit
            )}
          </Button>
        </div>
      }
    >
      <form id="invite-member-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-center gap-3 pb-2 border-b border-border">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--joborc-radius-sm)] border border-border bg-surface-elevated text-fg">
            <UserPlus className="h-4 w-4" />
          </div>
          <div className="text-xs text-fg-secondary">
            Send an invitation link to grant access to this workspace.
          </div>
        </div>

        {error ? (
          <div className="flex items-center gap-2 rounded-[var(--joborc-radius-sm)] border border-danger/20 bg-danger/10 p-2.5 text-xs text-danger">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-fg">
            {teamCopy.inviteDialog.emailLabel}
          </label>
          <Input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={teamCopy.inviteDialog.emailPlaceholder}
            required
            autoFocus
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-fg">
            {teamCopy.inviteDialog.roleLabel}
          </label>
          <Select
            aria-label={teamCopy.inviteDialog.roleLabel}
            value={role}
            onValueChange={(v) => setRole(v as 'owner' | 'member')}
            options={teamCopy.inviteDialog.roles.map((r) => ({
              value: r.value,
              label: r.label,
            }))}
          />
          <p className="text-[11px] text-fg-muted">
            {role === 'owner'
              ? 'Owners have full access to workspace settings, billing, member access, and resource deletion.'
              : 'Members can manage jobs, queues, schedules, workers, and API keys within projects.'}
          </p>
        </div>
      </form>
    </Dialog>
  );
}
