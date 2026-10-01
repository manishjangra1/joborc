'use client';

import * as React from 'react';
import { Dialog } from '@joborc/ui';
import { Button } from '@/components/ui/button';
import { apiKeysCopy } from '@/config/observe-manage';
import { ApiKeyRow } from './types';
import { RotateCw, AlertTriangle, Loader2, ShieldCheck } from 'lucide-react';

interface RotateApiKeyDialogProps {
  open: boolean;
  apiKey: ApiKeyRow | null;
  onClose: () => void;
  onConfirm: (keyId: string) => Promise<void>;
  isPending: boolean;
}

export function RotateApiKeyDialog({
  open,
  apiKey,
  onClose,
  onConfirm,
  isPending,
}: RotateApiKeyDialogProps) {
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
          <RotateCw className="h-4 w-4 text-warning" />
          <span className="text-sm font-semibold text-fg">{apiKeysCopy.rotateDialog.title}</span>
        </div>
      }
      footer={
        <div className="flex items-center justify-end gap-2 w-full">
          <Button variant="outline" size="sm" onClick={onClose} disabled={isPending}>
            {apiKeysCopy.rotateDialog.cancel}
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => onConfirm(apiKey.id)}
            disabled={isPending}
            className="bg-warning hover:bg-warning/90 text-black font-semibold border-none"
          >
            {isPending ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                {apiKeysCopy.rotateDialog.rotating}
              </>
            ) : (
              apiKeysCopy.rotateDialog.confirm
            )}
          </Button>
        </div>
      }
    >
      <div className="space-y-3.5 max-w-md text-xs">
        {/* Warning Banner */}
        <div className="flex items-start gap-2.5 rounded-lg border border-warning/30 bg-warning/10 p-3 text-warning">
          <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <span className="font-semibold text-fg">{apiKeysCopy.rotateDialog.warningTitle}</span>
            <p className="text-[11px] text-fg-muted leading-relaxed">
              Rotating creates a new secret key for <strong className="text-fg">{apiKey.name}</strong> and immediately revokes the existing credential.
            </p>
          </div>
        </div>

        {/* Credential Target Info */}
        <div className="rounded-md border border-border bg-surface-elevated/40 p-3 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-fg-muted">{apiKeysCopy.rotateDialog.targetKey}</span>
            <span className="font-medium text-fg">{apiKey.name}</span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-fg-muted">{apiKeysCopy.rotateDialog.currentPrefix}</span>
            <span className="font-mono text-fg text-[11px]">{prefix}••••••••</span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-fg-muted">{apiKeysCopy.rotateDialog.scopesPreserved}</span>
            <span className="font-mono text-fg text-[11px]">
              {apiKey.scopes?.length ?? 0} scopes
            </span>
          </div>
        </div>

        {/* Security / Impact Notice */}
        <div className="rounded-md border border-border bg-surface p-3 space-y-1.5">
          <div className="flex items-center gap-1.5 font-medium text-fg text-xs">
            <ShieldCheck className="h-4 w-4 text-brand" />
            <span>{apiKeysCopy.rotateDialog.immediateInvalidation}</span>
          </div>
          <p className="text-[11px] text-fg-muted leading-relaxed">
            {apiKeysCopy.rotateDialog.immediateInvalidationDesc}
          </p>
        </div>

        <p className="text-[11px] text-fg-muted">
          {apiKeysCopy.rotateDialog.oneTimeSecretNotice}
        </p>
      </div>
    </Dialog>
  );
}

