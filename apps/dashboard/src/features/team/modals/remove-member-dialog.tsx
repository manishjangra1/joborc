'use client';

import React from 'react';
import { Dialog } from '@joborc/ui';
import { Button } from '@/components/ui/button';
import { UserMinus, Loader2 } from 'lucide-react';

interface RemoveMemberDialogProps {
  open: boolean;
  onClose: () => void;
  memberName: string;
  memberEmail: string;
  isPending: boolean;
  onConfirm: () => Promise<void>;
}

export function RemoveMemberDialog({
  open,
  onClose,
  memberName,
  memberEmail,
  isPending,
  onConfirm,
}: RemoveMemberDialogProps) {
  return (
    <Dialog
      open={open}
      onClose={() => {
        if (!isPending) onClose();
      }}
      title="Remove member"
      footer={
        <div className="flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            disabled={isPending}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="danger"
            size="sm"
            disabled={isPending}
            onClick={onConfirm}
          >
            {isPending ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                Removing…
              </>
            ) : (
              'Remove member'
            )}
          </Button>
        </div>
      }
    >
      <div className="space-y-3">
        <div className="flex items-start gap-3 rounded-[var(--joborc-radius-sm)] border border-danger/20 bg-danger/10 p-3 text-xs text-danger">
          <UserMinus className="h-4 w-4 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold text-danger">Revoke workspace access</p>
            <p className="text-fg-secondary">
              Remove <span className="font-semibold text-fg">{memberName}</span> ({memberEmail}) from this organization? They will immediately lose access to all queues, jobs, and settings in this workspace.
            </p>
          </div>
        </div>
      </div>
    </Dialog>
  );
}
