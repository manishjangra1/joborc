'use client';

import * as React from 'react';
import { useState } from 'react';
import { Dialog } from '@jobinn/ui';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { settingsCopy } from '@/config/settings';
import { AlertTriangle, Loader2, Trash2 } from 'lucide-react';

interface DeleteAccountDialogProps {
  open: boolean;
  onClose: () => void;
  userEmail: string;
  onConfirm: () => Promise<void>;
}

export function DeleteAccountDialog({
  open,
  onClose,
  userEmail,
  onConfirm,
}: DeleteAccountDialogProps) {
  const [confirmInput, setConfirmInput] = useState('');
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      setConfirmInput('');
      setError(null);
      setIsPending(false);
    }
  }, [open]);

  const isValid =
    confirmInput.trim().toLowerCase() === userEmail.trim().toLowerCase() &&
    Boolean(userEmail.trim());

  const handleConfirm = async () => {
    if (!isValid) return;
    setError(null);
    setIsPending(true);
    try {
      await onConfirm();
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to delete account';
      setError(msg);
      setIsPending(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={() => {
        if (!isPending) onClose();
      }}
      title={
        <div className="flex items-center gap-2 text-danger">
          <AlertTriangle className="h-4 w-4" />
          <span>{settingsCopy.danger.dialog.title}</span>
        </div>
      }
      footer={
        <div className="flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            disabled={isPending}
            className="h-8 text-xs font-mono"
          >
            {settingsCopy.danger.dialog.cancel}
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={handleConfirm}
            disabled={!isValid || isPending}
            className="h-8 text-xs font-medium bg-danger hover:bg-danger/90 text-white border-transparent"
          >
            {isPending ? (
              <>
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                {settingsCopy.danger.dialog.deleting}
              </>
            ) : (
              <span className="flex items-center gap-1.5">
                <Trash2 className="h-3.5 w-3.5" />
                {settingsCopy.danger.dialog.confirm}
              </span>
            )}
          </Button>
        </div>
      }
    >
      <div className="space-y-4 text-xs">
        <p className="text-fg-secondary leading-relaxed">
          {settingsCopy.danger.dialog.description}
        </p>

        {error ? (
          <div className="rounded-[var(--jobinn-radius-sm)] border border-danger/20 bg-danger/10 p-2.5 text-danger font-mono text-[11px]">
            {error}
          </div>
        ) : null}

        <div className="space-y-2 pt-1">
          <label className="block font-medium text-fg">
            {settingsCopy.danger.dialog.confirmPrompt}
          </label>
          <div className="rounded border border-border bg-surface-elevated px-2.5 py-1.5 font-mono text-fg text-xs select-all">
            {userEmail || 'developer@example.com'}
          </div>
          <Input
            type="email"
            value={confirmInput}
            onChange={(e) => setConfirmInput(e.target.value)}
            placeholder="Type your email to confirm"
            className="text-xs font-mono"
            autoFocus
          />
        </div>
      </div>
    </Dialog>
  );
}
