'use client';

import React from 'react';
import { Dialog } from '@joborc/ui';
import { Button } from '@/components/ui/button';
import { ShieldAlert, Loader2 } from 'lucide-react';

interface TransferOwnershipDialogProps {
  open: boolean;
  onClose: () => void;
  memberName: string;
  memberEmail: string;
  isPending: boolean;
  onConfirm: () => Promise<void>;
}

export function TransferOwnershipDialog({
  open,
  onClose,
  memberName,
  memberEmail,
  isPending,
  onConfirm,
}: TransferOwnershipDialogProps) {
  return (
    <Dialog
      open={open}
      onClose={() => {
        if (!isPending) onClose();
      }}
      title="Transfer organization ownership"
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
                Transferring…
              </>
            ) : (
              'Confirm transfer'
            )}
          </Button>
        </div>
      }
    >
      <div className="space-y-3">
        <div className="flex items-start gap-3 rounded-[var(--joborc-radius-sm)] border border-warning/20 bg-warning/10 p-3 text-xs text-warning">
          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold text-fg">Are you sure you want to transfer ownership?</p>
            <p className="text-fg-secondary">
              You will transfer primary workspace control of this organization to{' '}
              <span className="font-semibold text-fg">{memberName}</span> ({memberEmail}). You will remain an organization member, but you will no longer have exclusive owner privileges.
            </p>
          </div>
        </div>
      </div>
    </Dialog>
  );
}
