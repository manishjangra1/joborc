'use client';

import React from 'react';
import { Dialog } from '@jobinn/ui';
import { Button } from '@/components/ui/button';
import { MailX, Loader2 } from 'lucide-react';

interface RevokeInviteDialogProps {
  open: boolean;
  onClose: () => void;
  email: string;
  isPending: boolean;
  onConfirm: () => Promise<void>;
}

export function RevokeInviteDialog({
  open,
  onClose,
  email,
  isPending,
  onConfirm,
}: RevokeInviteDialogProps) {
  return (
    <Dialog
      open={open}
      onClose={() => {
        if (!isPending) onClose();
      }}
      title="Revoke invitation"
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
                Revoking…
              </>
            ) : (
              'Revoke invitation'
            )}
          </Button>
        </div>
      }
    >
      <div className="space-y-3">
        <div className="flex items-start gap-3 rounded-[var(--jobinn-radius-sm)] border border-danger/20 bg-danger/10 p-3 text-xs text-danger">
          <MailX className="h-4 w-4 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold text-danger">Cancel pending invitation</p>
            <p className="text-fg-secondary">
              Revoke the pending invitation for <span className="font-semibold text-fg">{email}</span>? The invitation link will immediately expire and cannot be used to join this organization.
            </p>
          </div>
        </div>
      </div>
    </Dialog>
  );
}
