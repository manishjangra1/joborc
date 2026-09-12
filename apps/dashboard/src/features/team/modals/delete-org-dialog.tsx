'use client';

import React, { useState } from 'react';
import { Dialog } from '@jobinn/ui';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { AlertTriangle, Loader2 } from 'lucide-react';

interface DeleteOrgDialogProps {
  open: boolean;
  onClose: () => void;
  orgName: string;
  orgSlug: string;
  isPending: boolean;
  onConfirm: () => Promise<void>;
}

export function DeleteOrgDialog({
  open,
  onClose,
  orgName,
  orgSlug,
  isPending,
  onConfirm,
}: DeleteOrgDialogProps) {
  const [confirmInput, setConfirmInput] = useState('');

  const isConfirmed =
    confirmInput.trim().toLowerCase() === orgSlug.toLowerCase() ||
    confirmInput.trim().toLowerCase() === orgName.toLowerCase();

  const handleClose = () => {
    if (isPending) return;
    setConfirmInput('');
    onClose();
  };

  const handleDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isConfirmed) return;
    await onConfirm();
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      title="Delete organization"
      footer={
        <div className="flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleClose}
            disabled={isPending}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="delete-org-form"
            variant="danger"
            size="sm"
            disabled={isPending || !isConfirmed}
          >
            {isPending ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                Deleting…
              </>
            ) : (
              'Permanently delete organization'
            )}
          </Button>
        </div>
      }
    >
      <form id="delete-org-form" onSubmit={handleDelete} className="space-y-4">
        <div className="flex items-start gap-3 rounded-[var(--jobinn-radius-sm)] border border-danger/20 bg-danger/10 p-3 text-xs text-danger">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold text-danger">This action is destructive and irreversible.</p>
            <p className="text-fg-secondary">
              Deleting <span className="font-semibold text-fg">{orgName}</span> will permanently remove all associated projects, queues, jobs, API keys, webhook endpoints, and revoke all member access immediately.
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-medium text-fg">
            Type <span className="font-mono font-semibold text-danger">{orgSlug}</span> to confirm:
          </label>
          <Input
            value={confirmInput}
            onChange={(e) => setConfirmInput(e.target.value)}
            placeholder={orgSlug}
            className="font-mono text-xs"
            autoFocus
          />
        </div>
      </form>
    </Dialog>
  );
}
