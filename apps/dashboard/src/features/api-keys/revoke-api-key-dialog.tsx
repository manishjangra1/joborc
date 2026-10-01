'use client';

import * as React from 'react';
import { Dialog } from '@joborc/ui';
import { Button } from '@/components/ui/button';
import { apiKeysCopy } from '@/config/observe-manage';
import { ApiKeyRow } from './types';
import { Trash2, AlertOctagon, Loader2 } from 'lucide-react';

interface RevokeApiKeyDialogProps {
  open: boolean;
  apiKey: ApiKeyRow | null;
  onClose: () => void;
  onConfirm: (keyId: string) => Promise<void>;
  isPending: boolean;
}

export function RevokeApiKeyDialog({
  open,
  apiKey,
  onClose,
  onConfirm,
  isPending,
}: RevokeApiKeyDialogProps) {
  if (!apiKey) return null;

  const prefix = apiKey.keyPrefix || apiKey.prefix || 'jk_...';

  return (
    <Dialog
      open={open}
      onClose={() => {
        if (!isPending) onClose();
      }}
      title={
        <div className="flex items-center gap-2">
          <Trash2 className="h-4 w-4 text-danger" />
          <span className="text-sm font-semibold text-fg">{apiKeysCopy.revokeDialog.title}</span>
        </div>
      }
      footer={
        <div className="flex items-center justify-end gap-2 w-full">
          <Button variant="outline" size="sm" onClick={onClose} disabled={isPending}>
            {apiKeysCopy.revokeDialog.cancel}
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => onConfirm(apiKey.id)}
            disabled={isPending}
            className="bg-danger hover:bg-danger/90 text-white font-semibold border-none"
          >
            {isPending ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                {apiKeysCopy.revokeDialog.revoking}
              </>
            ) : (
              apiKeysCopy.revokeDialog.confirm
            )}
          </Button>
        </div>
      }
    >
      <div className="space-y-3.5 max-w-md text-xs">
        {/* Danger Alert */}
        <div className="flex items-start gap-2.5 rounded-lg border border-danger/30 bg-danger/10 p-3 text-danger">
          <AlertOctagon className="h-5 w-5 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <span className="font-semibold text-fg">{apiKeysCopy.revokeDialog.dangerTitle}</span>
            <p className="text-[11px] text-fg-muted leading-relaxed">
              {apiKeysCopy.revokeDialog.dangerDesc}
            </p>
          </div>
        </div>

        {/* Target Details */}
        <div className="rounded-md border border-border bg-surface-elevated/40 p-3 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-fg-muted">{apiKeysCopy.revokeDialog.targetKey}</span>
            <span className="font-medium text-fg">{apiKey.name}</span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-fg-muted">{apiKeysCopy.revokeDialog.currentPrefix}</span>
            <span className="font-mono text-fg text-[11px]">{prefix}••••••••</span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-fg-muted">{apiKeysCopy.revokeDialog.keyId}</span>
            <span className="font-mono text-fg-muted text-[11px]">{apiKey.id}</span>
          </div>
        </div>

        <p className="text-[11px] text-fg-muted">
          {apiKeysCopy.revokeDialog.warningNotice}
        </p>
      </div>
    </Dialog>
  );
}

